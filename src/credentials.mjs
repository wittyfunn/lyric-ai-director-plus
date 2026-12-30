// Per-endpoint encrypted API key vault (`folium.secrets` slot `apiKey`) +
// non-secret binding ledger (`store` key `endpointAuth`).
//
// Security invariants (folium-compound#495):
//   1. Keys are NEVER stored in plaintext in `folium.storage` (`mod-data.json`);
//      all secret material stays inside OS-encrypted `folium.secrets` (`apiKey`).
//   2. Every key is strictly bound to a deterministic normalized `endpointKey`
//      (`normalizeServiceEndpoint(rawBaseUrl).endpointKey`).
//   3. Upgrading from v1.1.0 / v2.0.0 with a pre-existing unbound `apiKey`
//      quarantines that secret in `vault.legacy` (`auth-pending`) — automatic
//      decisions, background prefetch, and testConnection NEVER send it until
//      the user explicitly confirms ownership or enters a new key.
//   4. Switching provider, modifying custom `baseUrl`, or switching to a local
//      loopback service (`localhost` / `127.0.0.1` / `[::1]`) NEVER carries
//      another endpoint's key; execution-layer `createBoundFetch` strips any
//      credential header not explicitly bound to the target URL.

import { normalizeServiceEndpoint } from './providers.mjs';

const VAULT_PREFIX = '\u0000stage-control-keys-v1:';
const AUTH_STORE_KEY = 'endpointAuth';
const MAX_VAULT_ENDPOINTS = 32;
const MAX_SECRET_UTF8_BYTES = 8000;
const utf8Encoder = new TextEncoder();

/** Non-reversible 64-bit dual-FNV1a tag for matching bound secret state without storing secrets in `mod-data.json`. */
const keyFingerprint = (secret) => {
  const str = `stage-control-v201:${String(secret ?? '')}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
};

const parseRawSecretSlot = (raw) => {
  if (typeof raw !== 'string' || !raw) {
    return { isVault: false, keys: {}, legacy: null, raw: '' };
  }
  if (raw.startsWith(VAULT_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(VAULT_PREFIX.length));
      const keys = {};
      for (const [ep, val] of Object.entries(parsed?.keys && typeof parsed.keys === 'object' ? parsed.keys : {})) {
        if (typeof ep === 'string' && ep && typeof val === 'string' && val) {
          keys[ep] = val;
        }
      }
      const legacy = typeof parsed?.legacy === 'string' && parsed.legacy ? parsed.legacy : null;
      return { isVault: true, keys, legacy, raw };
    } catch {
      return { isVault: true, keys: {}, legacy: null, raw: '' };
    }
  }
  return { isVault: false, keys: {}, legacy: null, raw: raw.trim() };
};

export const createCredentialManager = ({ folium, store }) => {
  let initPromise = null;
  let lastSelfWrittenRaw = undefined;
  let pendingNullEchoes = 0;
  let memVault = { keys: {}, legacy: null };
  let cachedStatus = {
    status: 'no-config',
    code: 'no-config',
    readyForAuto: false,
    endpointKey: null,
    isLoopback: false,
    hasLegacyKey: false,
    hasOtherKeys: false,
    message: '',
  };

  const loadAuthLedger = async () => {
    const raw = await store.get(AUTH_STORE_KEY);
    if (raw && raw.v === 1 && raw.bound && typeof raw.bound === 'object' && !Array.isArray(raw.bound)) {
      return { v: 1, bound: { ...raw.bound } };
    }
    return null;
  };

  const saveAuthLedger = async (ledger) => {
    const clean = { v: 1, bound: { ...(ledger?.bound ?? {}) } };
    await store.set(AUTH_STORE_KEY, clean);
    return clean;
  };

  const encodeVault = (keysObj, legacyVal) => `${VAULT_PREFIX}${JSON.stringify({ keys: keysObj, legacy: legacyVal })}`;

  const writeVaultToSecrets = async (vault, { ledger = null, protectEndpointKey = null } = {}) => {
    const rawKeys = {};
    for (const [ep, val] of Object.entries(vault?.keys ?? {})) {
      if (typeof ep === 'string' && ep && typeof val === 'string' && val) rawKeys[ep] = val;
    }
    const cleanLegacy = typeof vault?.legacy === 'string' && vault.legacy ? vault.legacy : null;

    // [P2-1] LRU cap (max 32 endpoints) & <8000 UTF-8 bytes safety limit (`modSecrets.cjs` max 8192B),
    // always protecting `protectEndpointKey` from eviction.
    const activeLedger = ledger ?? (await loadAuthLedger()) ?? { v: 1, bound: {} };
    const sortedEps = Object.keys(rawKeys).sort((a, b) => {
      if (a === protectEndpointKey) return -1;
      if (b === protectEndpointKey) return 1;
      const atA = Number(activeLedger.bound?.[a]?.at) || 0;
      const atB = Number(activeLedger.bound?.[b]?.at) || 0;
      return atB - atA;
    });

    const cleanKeys = {};
    const evictedEps = [];
    for (let i = 0; i < sortedEps.length; i += 1) {
      const ep = sortedEps[i];
      if (i < MAX_VAULT_ENDPOINTS) cleanKeys[ep] = rawKeys[ep];
      else evictedEps.push(ep);
    }

    const keptOrder = sortedEps.slice(0, Math.min(sortedEps.length, MAX_VAULT_ENDPOINTS));
    while (
      keptOrder.length > 1
      && utf8Encoder.encode(encodeVault(cleanKeys, cleanLegacy)).length > MAX_SECRET_UTF8_BYTES
    ) {
      const dropIdx = keptOrder[keptOrder.length - 1] === protectEndpointKey ? keptOrder.length - 2 : keptOrder.length - 1;
      if (dropIdx < 0) break;
      const [dropped] = keptOrder.splice(dropIdx, 1);
      delete cleanKeys[dropped];
      evictedEps.push(dropped);
    }

    const isEmpty = Object.keys(cleanKeys).length === 0 && !cleanLegacy;
    const targetRaw = isEmpty ? null : encodeVault(cleanKeys, cleanLegacy);
    if (targetRaw !== null && utf8Encoder.encode(targetRaw).length > MAX_SECRET_UTF8_BYTES) {
      throw new Error('密钥内容过长（超过宿主 8 KB 加密上限），请检查是否误粘贴了多余内容');
    }

    memVault = { keys: cleanKeys, legacy: cleanLegacy };

    if (evictedEps.length > 0 && activeLedger.bound) {
      let ledgerDirty = false;
      for (const ep of evictedEps) {
        if (activeLedger.bound[ep]?.mode === 'key') {
          delete activeLedger.bound[ep];
          ledgerDirty = true;
        }
      }
      if (ledgerDirty) await saveAuthLedger(activeLedger);
    }

    if (typeof folium?.secrets?.set === 'function') {
      lastSelfWrittenRaw = targetRaw;
      if (targetRaw === null) pendingNullEchoes += 1;
      else pendingNullEchoes = 0;
      await folium.secrets.set('apiKey', targetRaw);
    }
  };

  const init = () => {
    if (!initPromise) {
      initPromise = (async () => {
        const raw = (await folium?.secrets?.get?.('apiKey')) ?? null;
        const ledger = await loadAuthLedger();
        const parsed = parseRawSecretSlot(raw);

        if (parsed.isVault) {
          memVault = { keys: parsed.keys, legacy: parsed.legacy };
          lastSelfWrittenRaw = raw;
          // [P2-1] Self-heal missing/desynced `endpointAuth` in `mod-data.json` from encrypted `parsed.keys`
          // (never auto-binding `parsed.legacy`!).
          const healedBound = { ...(ledger?.bound ?? {}) };
          let healed = !ledger;
          const now = Date.now();
          for (const [ep, val] of Object.entries(parsed.keys)) {
            const fp = keyFingerprint(val);
            if (!healedBound[ep] || healedBound[ep].mode !== 'key' || healedBound[ep].fp !== fp) {
              healedBound[ep] = { mode: 'key', fp, at: Number(healedBound[ep]?.at) || now };
              healed = true;
            }
          }
          for (const [ep, meta] of Object.entries(healedBound)) {
            if (meta?.mode === 'key' && !parsed.keys[ep]) {
              delete healedBound[ep];
              healed = true;
            }
          }
          if (healed) await saveAuthLedger({ v: 1, bound: healedBound });
          return;
        }

        if (parsed.raw) {
          const fp = keyFingerprint(parsed.raw);
          const matchedEndpoints = Object.entries(ledger?.bound ?? {})
            .filter(([, meta]) => meta?.mode === 'key' && meta?.fp === fp)
            .map(([ep]) => ep);

          if (ledger && matchedEndpoints.length > 0) {
            const keys = {};
            for (const ep of matchedEndpoints) keys[ep] = parsed.raw;
            memVault = { keys, legacy: null };
            await writeVaultToSecrets(memVault, { ledger });
            return;
          }

          // Unbound pre-existing key (v1.1.0 / v2.0.0 upgrade): quarantine in `legacy`, NEVER auto-bind!
          const initLedger = ledger ?? { v: 1, bound: {} };
          memVault = { keys: {}, legacy: parsed.raw };
          await saveAuthLedger(initLedger);
          await writeVaultToSecrets(memVault, { ledger: initLedger });
          return;
        }

        memVault = { keys: {}, legacy: null };
        if (!ledger) await saveAuthLedger({ v: 1, bound: {} });
      })();
    }
    return initPromise;
  };

  /** Syncs synchronous UI snapshot returned by `director.getState().auth`. */
  const updateCachedStatus = (info) => {
    cachedStatus = {
      status: info.status,
      code: info.code,
      readyForAuto: Boolean(info.readyForAuto),
      endpointKey: info.endpointKey ?? null,
      isLoopback: Boolean(info.isLoopback),
      hasLegacyKey: Boolean(info.hasLegacyKey),
      hasOtherKeys: Boolean(info.hasOtherKeys),
      message: info.message ?? '',
    };
    return info;
  };

  const inspectEndpoint = async (rawBaseUrl, { forManualTest = false } = {}) => {
    await init();
    const hasLegacyKey = Boolean(memVault.legacy);
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    if (!norm.ok) {
      return updateCachedStatus({
        ok: false,
        status: norm.code,
        code: norm.code,
        readyForAuto: false,
        endpointKey: null,
        isLoopback: false,
        hasLegacyKey,
        hasOtherKeys: Object.keys(memVault.keys).length > 0,
        message: norm.reason,
      });
    }

    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    const record = ledger.bound?.[norm.endpointKey] ?? null;
    const boundSecret = memVault.keys[norm.endpointKey] ?? '';
    const hasOtherKeys = Object.keys(memVault.keys).some((k) => k !== norm.endpointKey && Boolean(memVault.keys[k]));

    // 1) Confirmed key bound specifically to this normalized `endpointKey`
    if (record?.mode === 'key' && boundSecret && record.fp === keyFingerprint(boundSecret)) {
      const info = {
        ok: true,
        status: 'bound-key',
        code: 'ok',
        readyForAuto: true,
        authMode: 'key',
        apiKey: boundSecret,
        boundEndpointKey: norm.endpointKey,
        endpointKey: norm.endpointKey,
        norm,
        isLoopback: norm.isLoopback,
        hasLegacyKey,
        hasOtherKeys,
        message: '',
      };
      updateCachedStatus(info);
      return info;
    }

    // 2) Strict loopback local service (`localhost` / `127.0.0.1` / `[::1]`)
    if (norm.isLoopback) {
      const autoKeylessAllowed = record?.mode === 'none' || (!record && !hasLegacyKey && !hasOtherKeys);
      if (autoKeylessAllowed) {
        const info = {
          ok: true,
          status: 'bound-keyless',
          code: 'ok',
          readyForAuto: true,
          authMode: 'none',
          apiKey: '',
          boundEndpointKey: norm.endpointKey,
          endpointKey: norm.endpointKey,
          norm,
          isLoopback: true,
          hasLegacyKey,
          hasOtherKeys,
          message: '',
        };
        updateCachedStatus(info);
        return info;
      }

      const pendingMsg = '已切换到本机服务地址，已暂停自动请求与预取（旧密钥绝不发往本机服务）；请点击“确认本机无密钥模式”恢复自动请求';
      updateCachedStatus({
        ok: false,
        status: 'auth-pending',
        code: 'auth-pending',
        readyForAuto: false,
        endpointKey: norm.endpointKey,
        isLoopback: true,
        hasLegacyKey,
        hasOtherKeys,
        message: pendingMsg,
      });

      if (forManualTest) {
        return {
          ok: true,
          status: 'bound-keyless',
          code: 'ok',
          readyForAuto: false,
          authMode: 'none',
          apiKey: '',
          boundEndpointKey: norm.endpointKey,
          endpointKey: norm.endpointKey,
          norm,
          isLoopback: true,
          hasLegacyKey,
          hasOtherKeys,
          message: pendingMsg,
        };
      }

      return {
        ok: false,
        status: 'auth-pending',
        code: 'auth-pending',
        readyForAuto: false,
        endpointKey: norm.endpointKey,
        norm,
        isLoopback: true,
        hasLegacyKey,
        hasOtherKeys,
        message: pendingMsg,
      };
    }

    // 3) Remote HTTPS service without a bound key for `norm.endpointKey`
    if (hasLegacyKey) {
      return updateCachedStatus({
        ok: false,
        status: 'auth-pending',
        code: 'auth-pending',
        readyForAuto: false,
        endpointKey: norm.endpointKey,
        norm,
        isLoopback: false,
        hasLegacyKey: true,
        hasOtherKeys,
        message: '升级或切换地址后旧密钥归属待确认，已暂停自动请求与预取；请重新填写密钥，或确认旧密钥归属当前地址',
      });
    }

    if (hasOtherKeys) {
      return updateCachedStatus({
        ok: false,
        status: 'auth-pending',
        code: 'auth-pending',
        readyForAuto: false,
        endpointKey: norm.endpointKey,
        norm,
        isLoopback: false,
        hasLegacyKey: false,
        hasOtherKeys: true,
        message: '服务地址已变更，当前地址尚未绑定密钥，已暂停自动请求与预取；请为当前地址填写密钥',
      });
    }

    return updateCachedStatus({
      ok: false,
      status: 'no-key',
      code: 'no-key',
      readyForAuto: false,
      endpointKey: norm.endpointKey,
      norm,
      isLoopback: false,
      hasLegacyKey: false,
      hasOtherKeys: false,
      message: '还没有填写 API 密钥（可在面板直接填写绑定，或到 设置 → 模组 → 花笺出品 · AI 歌词舞台总控 填写）',
    });
  };

  /** Handles external user edits to `{ key: 'apiKey', type: 'secret' }` in Folia Settings. */
  const onExternalSecretChanged = async (rawBaseUrl) => {
    await init();
    const raw = (await folium?.secrets?.get?.('apiKey')) ?? null;
    // [P1-2] Content-snapshot echo deduplication across Electron dual-channel async IPC
    if (raw === lastSelfWrittenRaw) {
      if (raw === null) {
        if (pendingNullEchoes > 0) {
          pendingNullEchoes -= 1;
          return false;
        }
      } else {
        return false;
      }
    }
    pendingNullEchoes = 0;

    const parsed = parseRawSecretSlot(raw);
    if (parsed.isVault) {
      memVault = { keys: parsed.keys, legacy: parsed.legacy };
      lastSelfWrittenRaw = raw;
      await inspectEndpoint(rawBaseUrl);
      return true;
    }

    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    const norm = normalizeServiceEndpoint(rawBaseUrl);

    // [P1-1] Native Folia Settings "清除" button clears the entire single secret slot without writing residual envelope back!
    if (!parsed.raw) {
      memVault = { keys: {}, legacy: null };
      for (const [ep, meta] of Object.entries(ledger.bound ?? {})) {
        if (meta?.mode === 'key') delete ledger.bound[ep];
      }
      await saveAuthLedger(ledger);
      if (raw !== null) {
        await writeVaultToSecrets(memVault, { ledger });
      } else {
        lastSelfWrittenRaw = null;
      }
      await inspectEndpoint(rawBaseUrl);
      return true;
    }

    if (norm.ok) {
      memVault.keys[norm.endpointKey] = parsed.raw;
      memVault.legacy = null;
      ledger.bound[norm.endpointKey] = { mode: 'key', fp: keyFingerprint(parsed.raw), at: Date.now() };
      await saveAuthLedger(ledger);
      await writeVaultToSecrets(memVault, { ledger, protectEndpointKey: norm.endpointKey });
      await inspectEndpoint(rawBaseUrl);
      return true;
    }

    if (norm.code === 'no-config') {
      memVault.legacy = parsed.raw;
      await saveAuthLedger(ledger);
      await writeVaultToSecrets(memVault, { ledger });
      await inspectEndpoint(rawBaseUrl);
      return true;
    }

    // [P1-1] Reject absorbing secrets under `insecure-url` or `invalid-url`:
    // never pollute `vault.legacy`, and restore the secret slot to the prior clean `memVault`!
    await writeVaultToSecrets(memVault, { ledger });
    await inspectEndpoint(rawBaseUrl);
    return true;
  };

  const saveKeyForEndpoint = async (rawBaseUrl, newKey) => {
    await init();
    const trimmed = String(newKey ?? '').trim();
    if (!trimmed) throw new Error('请先输入有效的 API 密钥');
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    if (!norm.ok) throw Object.assign(new Error(norm.reason), { code: norm.code });
    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    memVault.keys[norm.endpointKey] = trimmed;
    memVault.legacy = null;
    ledger.bound[norm.endpointKey] = { mode: 'key', fp: keyFingerprint(trimmed), at: Date.now() };
    await saveAuthLedger(ledger);
    await writeVaultToSecrets(memVault, { ledger, protectEndpointKey: norm.endpointKey });
    return inspectEndpoint(rawBaseUrl);
  };

  const confirmLegacyKeyForEndpoint = async (rawBaseUrl) => {
    await init();
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    if (!norm.ok) throw Object.assign(new Error(norm.reason), { code: norm.code });
    const candidate = memVault.legacy;
    if (!candidate) throw new Error('当前没有待确认的旧密钥，请直接填写新密钥');
    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    memVault.keys[norm.endpointKey] = candidate;
    memVault.legacy = null;
    ledger.bound[norm.endpointKey] = { mode: 'key', fp: keyFingerprint(candidate), at: Date.now() };
    await saveAuthLedger(ledger);
    await writeVaultToSecrets(memVault, { ledger, protectEndpointKey: norm.endpointKey });
    return inspectEndpoint(rawBaseUrl);
  };

  const confirmKeylessLocalEndpoint = async (rawBaseUrl) => {
    await init();
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    if (!norm.ok) throw Object.assign(new Error(norm.reason), { code: norm.code });
    if (!norm.isLoopback) throw new Error('只有本机回环地址（localhost / 127.0.0.1 / [::1]）才能启用无密钥模式');
    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    delete memVault.keys[norm.endpointKey];
    ledger.bound[norm.endpointKey] = { mode: 'none', at: Date.now() };
    await saveAuthLedger(ledger);
    await writeVaultToSecrets(memVault, { ledger });
    return inspectEndpoint(rawBaseUrl);
  };

  const clearUnboundKey = async (rawBaseUrl) => {
    await init();
    memVault.legacy = null;
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    const ledger = (await loadAuthLedger()) ?? { v: 1, bound: {} };
    if (norm.ok && norm.isLoopback && !ledger.bound?.[norm.endpointKey]) {
      ledger.bound[norm.endpointKey] = { mode: 'pending', at: Date.now() };
      await saveAuthLedger(ledger);
    }
    await writeVaultToSecrets(memVault, { ledger });
    return inspectEndpoint(rawBaseUrl);
  };

  /** Execution-layer `fetch` wrapper that physically blocks protocol downgrade and unbound credential headers. */
  const createBoundFetch = (norm, authGrant) => async (url, init = {}) => {
    const targetNorm = normalizeServiceEndpoint(url);
    if (!targetNorm.ok) {
      throw Object.assign(new Error(targetNorm.reason), { code: targetNorm.code });
    }
    if (targetNorm.endpointKey !== norm.endpointKey) {
      throw Object.assign(new Error('请求目标地址与当前绑定接口不一致，已拒绝发包'), { code: 'auth-pending' });
    }
    const headers = { ...(init?.headers ?? {}) };
    const authorized = authGrant?.authMode === 'key'
      && authGrant?.boundEndpointKey === targetNorm.endpointKey
      && Boolean(authGrant?.apiKey);
    if (!authorized) {
      for (const hk of Object.keys(headers)) {
        const lower = hk.toLowerCase();
        if (lower === 'authorization' || lower === 'x-api-key' || lower === 'api-key') {
          delete headers[hk];
        }
      }
      if (!targetNorm.isLoopback) {
        throw Object.assign(new Error('当前接口地址尚未绑定有效密钥，已拦截外发请求'), { code: 'auth-pending' });
      }
    }
    return folium.net.fetch(url, { ...init, headers });
  };

  return {
    init,
    inspectEndpoint,
    onExternalSecretChanged,
    saveKeyForEndpoint,
    confirmLegacyKeyForEndpoint,
    confirmKeylessLocalEndpoint,
    clearUnboundKey,
    createBoundFetch,
    getCachedStatus: () => ({ ...cachedStatus }),
  };
};
