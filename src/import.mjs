// Painless legacy memory migration:
//   - Picks a JSON file via `folium.ui.pickFile({ accept: 'any' })` + `fetch(picked.url)`
//     with graceful fallback to `<input type="file">` on older hosts.
//   - Parses both `song:<source>:<id>` (`lyric-ai-director-plus` / `all-mode-director`)
//     and `decisions:<online?:><source>:<id>` (original `lyric-ai-director`).
//   - Gap-fills into `store` without clobbering existing memories, strips uninstalled
//     dead modes, resets imported manual picks to `locked: false`, and never throws
//     on corrupted JSON.

import { addFeedback, normalizeTaste } from './taste.mjs';

const SONG_KEY_PREFIX = 'song:';
const DECISION_KEY_PREFIX = 'decisions:';
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB safety ceiling

const safeJsonParse = (value) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value.replace(/^\uFEFF/, '').trim());
  } catch {
    return null;
  }
};

const stripOnlinePrefix = (rawKey) => String(rawKey ?? '').replace(/^online:/i, '').trim();

const normalizeDecisionRecord = (raw) => {
  const val = safeJsonParse(raw);
  if (!val || typeof val !== 'object' || typeof val.mode !== 'string' || !val.mode) return null;
  return {
    mode: val.mode,
    params: val.params && typeof val.params === 'object' ? val.params : {},
    ...(val.fx && typeof val.fx === 'object' ? { fx: val.fx } : {}),
    ...(typeof val.intensity === 'string' ? { intensity: val.intensity } : {}),
    ...(typeof val.altMode === 'string' && val.altMode !== val.mode ? { altMode: val.altMode } : {}),
    ...(val.altParams && typeof val.altParams === 'object' ? { altParams: val.altParams } : {}),
    reason: String(val.reason ?? '').slice(0, 60),
    confidence: Number(val.confidence) || 0.7,
    at: Number(val.at) || Date.now(),
  };
};

/** Parses raw JSON string or object from historical mod data files; returns `null` if malformed. */
export const parseLegacyData = (rawInput) => {
  const parsedRoot = typeof rawInput === 'string' ? safeJsonParse(rawInput) : rawInput;
  if (!parsedRoot || typeof parsedRoot !== 'object' || Array.isArray(parsedRoot)) return null;

  const hasDirectKeys = Object.keys(parsedRoot).some(
    (k) => k.startsWith(SONG_KEY_PREFIX) || k.startsWith(DECISION_KEY_PREFIX) || ['taste', 'modeProfiles', 'recent', 'recentModes', 'decisions'].includes(k),
  );
  const root = hasDirectKeys
    ? parsedRoot
    : (parsedRoot.data && typeof parsedRoot.data === 'object' && !Array.isArray(parsedRoot.data)
      ? parsedRoot.data
      : (parsedRoot.storage && typeof parsedRoot.storage === 'object' && !Array.isArray(parsedRoot.storage) ? parsedRoot.storage : parsedRoot));

  const songs = {};

  for (const [key, rawVal] of Object.entries(root)) {
    if (key.startsWith(SONG_KEY_PREFIX)) {
      const songKey = stripOnlinePrefix(key.slice(SONG_KEY_PREFIX.length));
      const entry = safeJsonParse(rawVal);
      if (!songKey || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const d = entry.d ? normalizeDecisionRecord(entry.d) : null;
      const uRaw = safeJsonParse(entry.u);
      const u = uRaw && typeof uRaw === 'object' && typeof uRaw.mode === 'string' && uRaw.mode
        ? {
          mode: uRaw.mode,
          ...(uRaw.params && typeof uRaw.params === 'object' ? { params: uRaw.params } : {}),
          ...(uRaw.fx && typeof uRaw.fx === 'object' ? { fx: uRaw.fx } : {}),
          at: Number(uRaw.at) || Date.now(),
        }
        : null;
      const b = entry.b && typeof entry.b === 'object' ? entry.b : null;
      const a = entry.a && typeof entry.a === 'object' ? entry.a : null;
      if (b || d || u || a) {
        songs[songKey] = { ...(songs[songKey] ?? {}), ...(b ? { b } : {}), ...(d ? { d } : {}), ...(u ? { u } : {}), ...(a ? { a } : {}), locked: false };
      }
    } else if (key.startsWith(DECISION_KEY_PREFIX)) {
      const songKey = stripOnlinePrefix(key.slice(DECISION_KEY_PREFIX.length));
      const d = normalizeDecisionRecord(rawVal);
      if (songKey && d && !songs[songKey]?.d) {
        songs[songKey] = { ...(songs[songKey] ?? {}), d, locked: false };
      }
    } else if (key === 'decisions') {
      const map = safeJsonParse(rawVal);
      if (map && typeof map === 'object' && !Array.isArray(map)) {
        for (const [subKey, subVal] of Object.entries(map)) {
          const songKey = stripOnlinePrefix(subKey);
          const d = normalizeDecisionRecord(subVal);
          if (songKey && d && !songs[songKey]?.d) {
            songs[songKey] = { ...(songs[songKey] ?? {}), d, locked: false };
          }
        }
      }
    }
  }

  const rawTaste = safeJsonParse(root.taste);
  const taste = rawTaste && typeof rawTaste === 'object' && Array.isArray(rawTaste.items) ? rawTaste : null;

  const rawProfiles = safeJsonParse(root.modeProfiles);
  const modeProfiles = rawProfiles && typeof rawProfiles === 'object' && !Array.isArray(rawProfiles) ? rawProfiles : {};

  const rawRecent = safeJsonParse(root.recentModes ?? root.recent);
  const recent = Array.isArray(rawRecent) ? rawRecent.filter((m) => typeof m === 'string' && m) : [];

  const rawStats = safeJsonParse(root.stats);
  const stats = rawStats && typeof rawStats === 'object' && !Array.isArray(rawStats) ? rawStats : null;

  return { songs, taste, modeProfiles, recent, stats };
};

const pickViaDomInput = () => new Promise((resolve) => {
  if (typeof document === 'undefined') {
    resolve({ ok: false, reason: 'unsupported' });
    return;
  }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  let settled = false;
  const finish = (res) => {
    if (settled) return;
    settled = true;
    input.remove();
    resolve(res);
  };
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) {
      finish({ ok: false, reason: 'cancelled' });
      return;
    }
    if (Number(file.size) > MAX_IMPORT_BYTES) {
      finish({ ok: false, reason: '文件超过 10 MB 上限，无法导入' });
      return;
    }
    try {
      const raw = await file.text();
      if (raw.length > MAX_IMPORT_BYTES) {
        finish({ ok: false, reason: '文件超过 10 MB 上限，无法导入' });
        return;
      }
      finish({ ok: true, raw, name: file.name });
    } catch (error) {
      finish({ ok: false, reason: String(error?.message ?? error) });
    }
  });
  input.addEventListener('cancel', () => finish({ ok: false, reason: 'cancelled' }));
  document.body?.appendChild(input);
  input.click();
});

/** Opens file picker via Folium 2 `pickFile` (or DOM `<input type="file">` fallback) and reads text. */
export const pickAndReadLegacyFile = async (folium) => {
  if (typeof folium?.ui?.pickFile === 'function') {
    try {
      const picked = await folium.ui.pickFile({ accept: 'any' });
      if (!picked) return { ok: false, reason: 'cancelled' };
      if (Number(picked.size) > MAX_IMPORT_BYTES) {
        return { ok: false, reason: '文件超过 10 MB 上限，无法导入' };
      }
      if (typeof globalThis.fetch === 'function' && picked.url) {
        const res = await globalThis.fetch(picked.url);
        if (!res?.ok) return { ok: false, reason: `读取文件失败（HTTP ${res?.status ?? 'error'}）` };
        const headerLen = Number(res.headers?.get?.('content-length') ?? 0);
        if (headerLen > MAX_IMPORT_BYTES) return { ok: false, reason: '文件超过 10 MB 上限，无法导入' };
        const raw = await res.text();
        if (raw.length > MAX_IMPORT_BYTES) return { ok: false, reason: '文件超过 10 MB 上限，无法导入' };
        return { ok: true, raw, name: picked.name ?? '' };
      }
      if (typeof folium?.net?.fetch === 'function' && picked.url) {
        const res = await folium.net.fetch(picked.url, { method: 'GET' });
        if (!res?.ok) return { ok: false, reason: `读取文件失败（HTTP ${res?.status ?? 'error'}）` };
        const raw = res.text();
        if (raw.length > MAX_IMPORT_BYTES) return { ok: false, reason: '文件超过 10 MB 上限，无法导入' };
        return { ok: true, raw, name: picked.name ?? '' };
      }
      return { ok: false, reason: 'no-fetch' };
    } catch (error) {
      return { ok: false, reason: String(error?.message ?? error) };
    }
  }
  return pickViaDomInput();
};

/** Gap-fills parsed legacy records into `store`, preserving existing data and dropping uninstalled modes. */
export const mergeLegacyIntoStore = async (store, parsed, liveModeIds = null) => {
  const summary = { addedSongs: 0, skippedExisting: 0, skippedDead: 0, mergedTaste: 0, mergedProfiles: 0 };
  if (!store || !parsed || typeof parsed !== 'object') return summary;

  const liveSet = liveModeIds instanceof Set
    ? liveModeIds
    : (Array.isArray(liveModeIds) ? new Set(liveModeIds) : null);
  const isLive = (modeId) => Boolean(modeId) && (!liveSet || liveSet.size === 0 || liveSet.has(modeId));

  for (const [songKey, incoming] of Object.entries(parsed.songs ?? {})) {
    const hadDecisionOrChoice = Boolean(incoming.d || incoming.u);
    const validU = incoming.u?.mode && isLive(incoming.u.mode) ? incoming.u : null;
    let validD = incoming.d?.mode && isLive(incoming.d.mode) ? { ...incoming.d } : null;
    if (validD?.altMode && !isLive(validD.altMode)) {
      delete validD.altMode;
      delete validD.altParams;
    }

    if (hadDecisionOrChoice && !validU && !validD) {
      summary.skippedDead += 1;
      continue;
    }

    const existing = await store.getSong(songKey);
    if (existing && (existing.d || existing.u)) {
      if (!existing.b && incoming.b) await store.saveBrief(songKey, incoming.b);
      if (!existing.a && incoming.a) await store.saveAudio(songKey, incoming.a);
      summary.skippedExisting += 1;
      continue;
    }

    let wrote = false;
    if (!existing?.b && incoming.b) {
      await store.saveBrief(songKey, incoming.b);
      wrote = true;
    }
    if (validD) {
      await store.saveDecision(songKey, validD);
      wrote = true;
    }
    if (validU) {
      await store.saveUserChoice(songKey, validU.mode, validU);
      wrote = true;
    }
    if (!existing?.a && incoming.a) {
      await store.saveAudio(songKey, incoming.a);
    }
    if (wrote) {
      await store.setLocked(songKey, false);
      summary.addedSongs += 1;
    }
  }

  if (Array.isArray(parsed.taste?.items) && parsed.taste.items.length > 0) {
    let curTaste = normalizeTaste(await store.getTaste());
    const existingKeys = new Set(curTaste.items.map((item) => item.k));
    for (const item of parsed.taste.items) {
      if (!item?.k || existingKeys.has(item.k)) continue;
      if (item.to && !isLive(item.to)) continue;
      curTaste = addFeedback(curTaste, item);
      existingKeys.add(item.k);
      summary.mergedTaste += 1;
    }
    if (summary.mergedTaste > 0) await store.saveTaste(curTaste);
  }

  if (parsed.modeProfiles && typeof parsed.modeProfiles === 'object') {
    const curProfiles = await store.getModeProfiles();
    for (const [modeId, prof] of Object.entries(parsed.modeProfiles)) {
      if (curProfiles[modeId] || !isLive(modeId)) continue;
      curProfiles[modeId] = prof;
      summary.mergedProfiles += 1;
    }
    if (summary.mergedProfiles > 0) await store.saveModeProfiles(curProfiles);
  }

  if (Array.isArray(parsed.recent) && parsed.recent.length > 0) {
    const curRecent = await store.getRecentModes();
    if (curRecent.length === 0) {
      const liveRecent = parsed.recent.filter(isLive).slice(0, 4).reverse();
      for (const modeId of liveRecent) await store.pushRecentMode(modeId);
    }
  }

  return summary;
};
