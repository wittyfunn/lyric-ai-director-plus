// Endpoint presets, strict HTTPS / loopback protocol whitelist, and deterministic
// service endpoint normalization (single source of truth across auto-decide,
// background prefetch, testConnection, listModels, and credential binding).

export const PROVIDERS = {
  custom: { label: '自定义（填下面的接口地址）', url: '' },
  openai: { label: 'OpenAI', url: 'https://api.openai.com/v1', thinking: 'reasoning_effort' },
  deepseek: { label: 'DeepSeek 深度求索', url: 'https://api.deepseek.com', thinking: 'thinking' },
  dashscope: { label: '阿里云百炼（通义千问）', url: 'https://dashscope.aliyuncs.com/compatible-mode/v1', thinking: 'enable_thinking' },
  zhipu: { label: '智谱 BigModel（GLM）', url: 'https://open.bigmodel.cn/api/paas/v4', thinking: 'thinking' },
  moonshot: { label: '月之暗面 Kimi', url: 'https://api.moonshot.cn/v1' },
  volcengine: { label: '火山方舟（豆包）', url: 'https://ark.cn-beijing.volces.com/api/v3', thinking: 'thinking' },
  siliconflow: { label: '硅基流动 SiliconFlow', url: 'https://api.siliconflow.cn/v1', thinking: 'enable_thinking' },
  openrouter: { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1' },
  gemini: { label: 'Google Gemini（OpenAI 兼容端点）', url: 'https://generativelanguage.googleapis.com/v1beta/openai', thinking: 'reasoning_effort' },
  ollama: { label: 'Ollama（本机）', url: 'http://localhost:11434/v1', local: true },
  lmstudio: { label: 'LM Studio（本机）', url: 'http://localhost:1234/v1', local: true },
};

/** The request fields each way of switching reasoning off sends. */
export const THINKING_OFF = {
  thinking: { thinking: { type: 'disabled' } },
  enable_thinking: { enable_thinking: false },
  reasoning_effort: { reasoning_effort: 'low' },
  reasoning_effort_none: { reasoning_effort: 'none' },
  none: {},
};

const HOST_RULES = [
  [/deepseek\.com/, 'thinking'],
  [/bigmodel\.cn/, 'thinking'],
  [/volces\.com/, 'thinking'],
  [/dashscope|aliyuncs\.com/, 'enable_thinking'],
  [/siliconflow/, 'enable_thinking'],
  [/api\.openai\.com/, 'reasoning_effort'],
  [/generativelanguage\.googleapis\.com/, 'reasoning_effort'],
];

export const thinkingMethodFor = ({ method, provider, url }) => {
  if (method && method !== 'auto') return method;
  if (PROVIDERS[provider]?.thinking) return PROVIDERS[provider].thinking;
  const host = String(url).toLowerCase();
  return HOST_RULES.find(([pattern]) => pattern.test(host))?.[1] ?? 'none';
};

export const baseUrlFor = ({ provider, baseUrl }) => String(baseUrl ?? '').trim() || PROVIDERS[provider]?.url || '';

/** True ONLY for explicit local loopback hosts (`localhost`, `127.0.0.1`, `::1` / `[::1]`). */
export const isStrictLoopbackHost = (hostname) => {
  const raw = String(hostname ?? '').trim().toLowerCase();
  const bare = raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw;
  return bare === 'localhost' || bare === '127.0.0.1' || bare === '::1';
};

const SCHEME_SLASH_SLASH_RE = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//;
const KNOWN_SCHEME_NO_SLASH_RE = /^(?:https?|ftp|file|ws|wss|data|javascript|blob|mailto):/i;
const NON_PORT_COLON_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d+(?:[/?#]|$))/;
const BARE_LOOPBACK_NO_SCHEME_RE = /^(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?::\d+)?(?:[/?#]|$)/i;
const LITERAL_LOOPBACK_AUTHORITY_RE = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

/**
 * Canonicalizes and validates a service base URL:
 *   - Allows `https:` for valid hosts without userinfo;
 *   - Allows `http:` ONLY for literal local loopback (`localhost`, `127.0.0.1`, `[::1]`) without userinfo;
 *   - Rejects non-loopback `http:` (including `0.0.0.0`, `[::]`, LAN IPs, `localhost.evil.com`, `127.0.0.1.evil.com`),
 *     embedded `user:pass@`, protocol-relative `//...`, and non-HTTP(S) schemes;
 *   - Produces a deterministic `endpointKey` (`lowercase scheme + lowercase host + non-default port + normalized base path`,
 *     with trailing `/`, `/chat/completions`, `/models`, query, and hash stripped; empty `/` normalized to `/v1`).
 */
export const normalizeServiceEndpoint = (rawBase) => {
  const raw = String(rawBase ?? '').trim();
  if (!raw) {
    return {
      ok: false,
      code: 'no-config',
      reason: '还没有选择服务商或填写接口地址（设置 → 模组 → 花笺出品 · AI 歌词舞台总控）',
    };
  }
  if (raw.startsWith('//') || raw.includes('\\')) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '接口地址格式有误：请填写完整的 https:// 地址或本机回环地址',
    };
  }

  let candidate = raw;
  const schemeMatch = SCHEME_SLASH_SLASH_RE.exec(raw);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'https' && scheme !== 'http') {
      return {
        ok: false,
        code: 'insecure-url',
        reason: '安全限制：仅允许 HTTPS 或本机回环 HTTP（localhost / 127.0.0.1 / [::1]）',
      };
    }
  } else if (KNOWN_SCHEME_NO_SLASH_RE.test(raw)) {
    if (/^https?:/i.test(raw)) {
      return {
        ok: false,
        code: 'invalid-url',
        reason: '接口地址格式有误：协议后缺少 //',
      };
    }
    return {
      ok: false,
      code: 'insecure-url',
      reason: '安全限制：仅允许 HTTPS 或本机回环 HTTP（localhost / 127.0.0.1 / [::1]）',
    };
  } else if (NON_PORT_COLON_RE.test(raw)) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '接口地址格式有误：请检查协议头或端口号',
    };
  } else if (BARE_LOOPBACK_NO_SCHEME_RE.test(raw)) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '本机服务地址请显式填写 http:// 或 https://（例如 http://127.0.0.1:11434/v1）',
    };
  } else {
    candidate = `https://${raw}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '接口地址格式有误，请检查拼写',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '安全限制：接口地址不允许包含账号或密码（user:pass@）',
    };
  }
  if (!parsed.hostname) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '接口地址缺少有效主机名',
    };
  }

  const rawAuthority = candidate.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
  if (rawAuthority.includes('@')) {
    return {
      ok: false,
      code: 'invalid-url',
      reason: '安全限制：接口地址不允许包含账号或密码（@）',
    };
  }

  const isLoopback = isStrictLoopbackHost(parsed.hostname) && LITERAL_LOOPBACK_AUTHORITY_RE.test(rawAuthority);
  const protocol = parsed.protocol.toLowerCase();

  if (protocol !== 'https:' && !(protocol === 'http:' && isLoopback)) {
    return {
      ok: false,
      code: 'insecure-url',
      reason: '安全限制：非本机服务必须使用 HTTPS（仅 localhost / 127.0.0.1 / [::1] 允许 HTTP）',
    };
  }

  let normPath = (parsed.pathname || '/')
    .replace(/\/{2,}/g, '/')
    .replace(/\/+$/, '')
    .replace(/\/(chat\/completions|models)$/i, '')
    .replace(/\/+$/, '');
  if (!normPath || normPath === '/') normPath = '/v1';

  const origin = parsed.origin.toLowerCase();
  const endpointKey = `${origin}${normPath}`;
  const query = parsed.search || '';
  const requestBaseUrl = `${endpointKey}${query}`;

  return {
    ok: true,
    endpointKey,
    requestBaseUrl,
    origin,
    path: normPath,
    query,
    protocol,
    isLoopback,
  };
};

export const isLocalUrl = (url) => {
  const norm = normalizeServiceEndpoint(url);
  return Boolean(norm.ok && norm.isLoopback);
};

export const endpointUrl = (base, endpoint) => {
  const raw = String(base ?? '').trim();
  if (!raw) return null;
  const norm = normalizeServiceEndpoint(raw);
  if (!norm.ok) {
    throw Object.assign(new Error(norm.reason), { code: norm.code });
  }
  const cleanEndpoint = String(endpoint ?? '').replace(/^\/+/, '');
  return `${norm.endpointKey}/${cleanEndpoint}${norm.query}`;
};
