// OpenAI-compatible chat calls through `folium.net.fetch` (host-side, no CORS),
// enforcing strict HTTPS / loopback URL validation and execution-layer credential
// binding checks before any packet leaves the mod.

import { endpointUrl, normalizeServiceEndpoint } from './providers.mjs';

const TIMEOUT_MS = 45000;
const MAX_TOKENS = 1200;
const MAX_ATTEMPTS = 7;
const OPTIONAL_FIELDS = ['response_format', 'thinking', 'enable_thinking', 'reasoning_effort', 'temperature'];

const abortError = () => Object.assign(new Error('请求已取消'), { name: 'AbortError', aborted: true });

const raceWithSignal = (promise, signal) => {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (val) => { signal.removeEventListener('abort', onAbort); resolve(val); },
      (err) => { signal.removeEventListener('abort', onAbort); reject(err); },
    );
  });
};

const extractJson = (raw) => {
  let text = String(raw ?? '').trim();
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (text.startsWith('```')) text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '').trim();
  if (!text.startsWith('{')) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) text = text.slice(start, end + 1);
  }
  return JSON.parse(text);
};

const contentOf = (message) => {
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text ?? '')).join('');
  return '';
};

export const usageOf = (usage) => ({
  input: Number(usage?.prompt_tokens) || 0,
  output: Number(usage?.completion_tokens) || 0,
  cached: Number(usage?.prompt_cache_hit_tokens ?? usage?.prompt_tokens_details?.cached_tokens) || 0,
  reasoning: Number(usage?.completion_tokens_details?.reasoning_tokens) || 0,
});

const redact = (text, apiKey) => String(text)
  .split(apiKey || '\u0000').join('[已隐藏]')
  .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]{8,}/gi, '$1[已隐藏]')
  .replace(/("?(?:api[_-]?key|authorization|token)"?\s*[:=]\s*"?)[^"\s,}]{8,}/gi, '$1[已隐藏]');

const explainStatus = (status) => ({
  401: '密钥无效或已过期',
  402: '账户余额不足',
  403: '没有权限使用这个模型或接口',
  404: '地址或模型名不对（用“测试连接”看看可用的模型）',
  429: '请求太频繁或额度用完了',
}[status] ?? (status >= 500 ? '服务商那边出错了，稍后再试' : ''));

/**
 * Execution-layer defense-in-depth: verifies the target URL satisfies the strict
 * HTTPS / loopback whitelist and ensures `apiKey` is NEVER attached unless its
 * `boundEndpointKey` matches the normalized target endpoint.
 */
const resolveAuthorizedKey = ({ baseUrl, targetUrl, apiKey, boundEndpointKey, authMode }) => {
  const targetNorm = normalizeServiceEndpoint(targetUrl || baseUrl);
  if (!targetNorm.ok) {
    throw Object.assign(new Error(targetNorm.reason), { code: targetNorm.code });
  }
  if (authMode === 'none') {
    if (boundEndpointKey !== undefined && boundEndpointKey !== targetNorm.endpointKey) {
      throw Object.assign(new Error('请求目标地址与当前绑定接口不一致，已拒绝发包'), { code: 'auth-pending' });
    }
    if (targetNorm.isLoopback) return '';
    throw Object.assign(new Error('非本机接口不允许无密钥模式，已拦截请求'), { code: 'auth-pending' });
  }
  if (boundEndpointKey !== undefined) {
    if (!boundEndpointKey || boundEndpointKey !== targetNorm.endpointKey) {
      throw Object.assign(new Error('服务地址已变更或旧密钥归属待确认，已拦截请求以防密钥外发'), { code: 'auth-pending' });
    }
  }
  return String(apiKey ?? '');
};

const headersFor = (effectiveApiKey) => ({
  'Content-Type': 'application/json',
  ...(effectiveApiKey ? { Authorization: `Bearer ${effectiveApiKey}` } : {}),
});

const bodyFor = ({ model, temperature, thinkingFields, messages, system, user }, compat) => {
  const msgList = Array.isArray(messages) && messages.length > 0
    ? messages
    : [{ role: 'system', content: system }, { role: 'user', content: user }];
  const body = {
    model,
    messages: msgList,
    temperature,
    stream: false,
    response_format: { type: 'json_object' },
    ...thinkingFields,
  };
  if (compat.reasoningEffort && 'reasoning_effort' in body) {
    body.reasoning_effort = compat.reasoningEffort;
  }
  body[compat.maxTokensField ?? 'max_tokens'] = MAX_TOKENS;
  for (const field of compat.drop ?? []) delete body[field];
  return body;
};

const nextCompat = (compat, body, errorText) => {
  const text = errorText.toLowerCase();
  if ((compat.maxTokensField ?? 'max_tokens') === 'max_tokens' && text.includes('max_tokens')) {
    return { ...compat, maxTokensField: 'max_completion_tokens' };
  }
  if (
    body.reasoning_effort === 'none'
    && !compat.reasoningEffort
    && (text.includes('none') || text.includes('invalid value') || text.includes('supported values'))
    && !text.includes('unrecognized request argument')
  ) {
    return { ...compat, reasoningEffort: 'low' };
  }
  const named = OPTIONAL_FIELDS.find((field) => field in body && text.includes(field));
  const field = named ?? OPTIONAL_FIELDS.find((name) => name in body);
  if (!field) return null;
  return { ...compat, drop: [...new Set([...(compat.drop ?? []), field])] };
};

export const chatJson = async ({
  fetch,
  baseUrl,
  apiKey,
  boundEndpointKey = undefined,
  authMode = undefined,
  model,
  temperature,
  thinkingFields = {},
  messages = null,
  system = '',
  user = '',
  compat: start = {},
  signal = null,
}) => {
  if (signal?.aborted) throw abortError();
  const url = endpointUrl(baseUrl, 'chat/completions');
  if (!url) throw new Error('还没有选择服务商或填写接口地址');
  if (!model) throw new Error('还没有填写模型名');
  const effectiveKey = resolveAuthorizedKey({ baseUrl, targetUrl: url, apiKey, boundEndpointKey, authMode });

  let compat = { drop: [], ...start };
  const started = performance.now();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (signal?.aborted) throw abortError();
    const body = bodyFor({ model, temperature, thinkingFields, messages, system, user }, compat);
    let response;
    try {
      const reqInit = {
        method: 'POST',
        headers: headersFor(effectiveKey),
        body: JSON.stringify(body),
        timeoutMs: TIMEOUT_MS,
      };
      response = await raceWithSignal(fetch(url, reqInit), signal);
    } catch (error) {
      if (error?.name === 'AbortError' || error?.aborted || signal?.aborted) throw abortError();
      throw new Error(`连不上接口：${redact(error?.message ?? error, effectiveKey)}`);
    }
    if (response.ok) {
      let data;
      try {
        data = response.json();
      } catch {
        throw new Error('接口返回的不是 JSON（地址可能填错了）');
      }
      const choice = data?.choices?.[0];
      const text = contentOf(choice?.message);
      const usage = usageOf(data?.usage);
      const thought = Boolean(choice?.message?.reasoning_content || choice?.message?.reasoning || usage.reasoning > 0);
      if (!text) {
        throw new Error(choice?.finish_reason === 'length'
          ? '回答被长度上限截断：这个模型可能在“思考”，在设置里换一种关闭思考的方式，或换个模型'
          : '接口返回了空内容');
      }
      let json;
      try {
        json = extractJson(text);
      } catch {
        throw new Error(`模型没有按要求返回 JSON：${text.slice(0, 120)}`);
      }
      return { json, usage, ms: Math.round(performance.now() - started), thought, compat };
    }
    const errorText = (() => {
      try {
        return redact(response.text(), effectiveKey);
      } catch {
        return '';
      }
    })();
    const retryable = response.status === 400 || response.status === 422;
    const next = retryable ? nextCompat(compat, body, errorText) : null;
    if (!next) {
      const hint = explainStatus(response.status);
      throw new Error(`接口返回 ${response.status}${hint ? `（${hint}）` : ''}：${errorText.slice(0, 240) || response.statusText}`);
    }
    compat = next;
  }
  throw new Error('接口一直拒绝请求，换个模型试试');
};

export const listModels = async ({ fetch, baseUrl, apiKey, boundEndpointKey = undefined, authMode = undefined }) => {
  const url = endpointUrl(baseUrl, 'models');
  if (!url) throw new Error('还没有选择服务商或填写接口地址');
  const effectiveKey = resolveAuthorizedKey({ baseUrl, targetUrl: url, apiKey, boundEndpointKey, authMode });
  const response = await fetch(url, { method: 'GET', headers: headersFor(effectiveKey), timeoutMs: 15000 });
  if (!response.ok) {
    const hint = explainStatus(response.status);
    throw new Error(`获取模型列表失败 ${response.status}${hint ? `（${hint}）` : ''}`);
  }
  const data = response.json();
  const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.models) ? data.models : []);
  return list.map((item) => (typeof item === 'string' ? item : item?.id ?? item?.name)).filter(Boolean).sort();
};

const PING_SYSTEM = '只输出一个 JSON 对象：{"ok": true, "word": "一个描述夜晚的中文词"}';

export const testConnection = async ({ fetch, baseUrl, apiKey, boundEndpointKey = undefined, authMode = undefined, model, thinkingFields, compat }) => {
  const report = { models: null, modelsError: null, modelListed: null, chat: null, chatError: null };
  try {
    report.models = await listModels({ fetch, baseUrl, apiKey, boundEndpointKey, authMode });
    report.modelListed = report.models.length === 0 ? null : report.models.includes(model);
  } catch (error) {
    report.modelsError = String(error?.message ?? error);
  }
  if (model) {
    try {
      report.chat = await chatJson({ fetch, baseUrl, apiKey, boundEndpointKey, authMode, model, temperature: 0.2, thinkingFields, system: PING_SYSTEM, user: '测试', compat });
    } catch (error) {
      report.chatError = String(error?.message ?? error);
    }
  }
  return report;
};
