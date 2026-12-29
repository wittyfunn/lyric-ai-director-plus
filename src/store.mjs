// Per-song memory and user preferences in the mod's 1 MB data file (`folium.storage`).
// Enforces a 450-song LRU budget, serializes all read-modify-write mutations via
// `writeChain`, ensures every created `song:*` entry is registered in `index`
// (zero permanent orphan keys), caps third-party AI mode profiles at 100, and runs
// up to 3 rounds of 1/4 oldest-song eviction on storage quota errors while
// keeping `taste`, `casting`, `snapshot`, `stats`, and `compat` intact.

const SONG_PREFIX = 'song:';
const INDEX_KEY = 'index';
const RECENT_KEY = 'recentModes';
const RECENT_OWNER_KEY = 'lastRecentSong';
const LEGACY_RECENT_KEY = 'recent';
const REASON_MAX = 60;

export const MAX_SONGS = 450;
export const MAX_MODE_PROFILES = 100;
export const MAX_RECENT_MODES = 4;

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const VALID_STRATEGIES = ['balanced', 'builtin', 'mod'];

const clamp01 = (val) => Math.min(1, Math.max(0, Number(val) || 0));
const round2 = (val) => Math.round(clamp01(val) * 100) / 100;

export const compactBrief = (brief) => {
  const out = {
    summary: String(brief?.summary ?? '').slice(0, 80),
    mood: Array.isArray(brief?.mood) ? brief.mood.slice(0, 4) : [],
    tags: Array.isArray(brief?.tags) ? brief.tags.slice(0, 6) : [],
    arc: String(brief?.arc ?? '').slice(0, 60),
    contrast: String(brief?.contrast ?? '').slice(0, 60),
    imagery: Array.isArray(brief?.imagery) ? brief.imagery.slice(0, 4) : [],
    energy: brief?.energy ?? null,
    visual: brief?.visual ?? null,
    known: Boolean(brief?.known),
    confidence: Number(brief?.confidence) || 0,
  };
  if (VALID_PACES.includes(brief?.pace)) out.pace = brief.pace;
  if (VALID_VALENCES.includes(brief?.valence)) out.valence = brief.valence;
  return out;
};

export const compactAudio = (fp) => {
  if (!fp || typeof fp !== 'object') return null;
  const ph = ['s', 'm', 'd'].includes(fp.ph) ? fp.ph : 'm';
  return {
    e: round2(fp.e),
    b: round2(fp.b),
    d: round2(fp.d),
    p: round2(fp.p),
    ph,
  };
};

export const createStore = (storage, log = null) => {
  let index = null; // song keys, most recent first
  let indexLoadPromise = null;
  let writeChain = Promise.resolve();

  const enqueueWrite = (fn) => {
    const task = writeChain.then(fn, fn);
    writeChain = task.catch(() => {});
    return task;
  };

  const loadIndex = async () => {
    if (index) return index;
    if (!indexLoadPromise) {
      indexLoadPromise = (async () => {
        const stored = await storage.get(INDEX_KEY);
        index = Array.isArray(stored) ? [...stored] : [];
        return index;
      })().finally(() => {
        indexLoadPromise = null;
      });
    }
    return indexLoadPromise;
  };

  /* Evicts oldest 1/4 song entries per round (up to 3 rounds) when hitting the 1 MB cap. */
  const safeSet = async (key, value) => {
    let lastError = null;
    for (let round = 0; round <= 3; round += 1) {
      try {
        if (value === null || value === undefined) {
          if (typeof storage.delete === 'function') await storage.delete(key);
          else await storage.set(key, null);
        } else {
          await storage.set(key, value);
        }
        return;
      } catch (error) {
        lastError = error;
        if (round === 3) break;
        const keys = await loadIndex();
        if (keys.length === 0) break;
        const dropCount = Math.max(1, Math.ceil(keys.length / 4));
        const drop = keys.splice(keys.length - dropCount, dropCount);
        log?.warn?.(`写入存储超限（第 ${round + 1} 轮），清理最旧 ${drop.length} 首歌曲记忆后重试`, {
          message: String(error?.message ?? error),
        });
        await Promise.all(drop.map((songKey) => storage.delete?.(`${SONG_PREFIX}${songKey}`)));
        await storage.set(INDEX_KEY, keys);
      }
    }
    throw lastError;
  };

  const registerInIndexUnsafe = async (songKey, moveToFront = true) => {
    const keys = await loadIndex();
    const at = keys.indexOf(songKey);
    if (at !== -1 && !moveToFront) return;
    if (at !== -1) keys.splice(at, 1);
    keys.unshift(songKey);
    const evicted = keys.splice(MAX_SONGS);
    await Promise.all(evicted.map((key) => storage.delete?.(`${SONG_PREFIX}${key}`)));
    await safeSet(INDEX_KEY, keys);
  };

  const removeFromIndexUnsafe = async (songKey) => {
    const keys = await loadIndex();
    const at = keys.indexOf(songKey);
    if (at !== -1) {
      keys.splice(at, 1);
      await safeSet(INDEX_KEY, keys);
    }
  };

  const getSongRaw = async (songKey) => (songKey ? (await storage.get(`${SONG_PREFIX}${songKey}`)) ?? null : null);
  const getSong = async (songKey) => {
    await writeChain;
    return getSongRaw(songKey);
  };

  const putSong = (songKey, patch, { updateLru = true, allowCreate = true } = {}) => enqueueWrite(async () => {
    if (!songKey) return null;
    const existing = await getSongRaw(songKey);
    if (!existing && !allowCreate) return null;
    const entry = { ...(existing ?? {}), ...patch };
    for (const [k, v] of Object.entries(entry)) {
      if (v === undefined) delete entry[k];
    }
    if (Object.keys(entry).length === 0) {
      if (existing) {
        await storage.delete?.(`${SONG_PREFIX}${songKey}`);
        await removeFromIndexUnsafe(songKey);
      }
      return null;
    }
    await safeSet(`${SONG_PREFIX}${songKey}`, entry);
    // Always register new song:* keys in `index` even when `updateLru` is false so no orphan can ever escape LRU eviction.
    await registerInIndexUnsafe(songKey, updateLru);
    return entry;
  });

  const deleteSong = (songKey) => enqueueWrite(async () => {
    if (!songKey) return;
    await storage.delete?.(`${SONG_PREFIX}${songKey}`);
    await removeFromIndexUnsafe(songKey);
  });

  const saveDecision = (songKey, decision) => {
    const intensity = decision?.intensity ?? decision?.animationIntensity;
    const altMode = typeof decision?.altMode === 'string' && decision.altMode && decision.altMode !== decision.mode
      ? decision.altMode
      : undefined;
    const altParams = altMode && decision?.altParams && Object.keys(decision.altParams).length > 0
      ? decision.altParams
      : undefined;
    return putSong(songKey, {
      d: {
        mode: decision.mode,
        params: decision.params ?? {},
        ...(decision.fx && Object.keys(decision.fx).length > 0 ? { fx: decision.fx } : {}),
        ...(VALID_INTENSITIES.includes(intensity) ? { intensity } : {}),
        ...(altMode ? { altMode } : {}),
        ...(altParams ? { altParams } : {}),
        reason: String(decision.reason ?? '').slice(0, REASON_MAX),
        confidence: Number(decision.confidence) || 0,
        at: decision.at ?? Date.now(),
      },
    });
  };

  const saveUserChoice = (songKey, mode, { params, fx, intensity } = {}) => putSong(songKey, {
    u: {
      mode,
      ...(params && Object.keys(params).length > 0 ? { params } : {}),
      ...(fx && Object.keys(fx).length > 0 ? { fx } : {}),
      ...(VALID_INTENSITIES.includes(intensity) ? { intensity } : {}),
      at: Date.now(),
    },
  });

  const saveAudio = (songKey, audioFp, { allowCreate = true } = {}) => {
    const compact = compactAudio(audioFp);
    if (!songKey || !compact) return Promise.resolve(null);
    return putSong(songKey, { a: compact }, { updateLru: false, allowCreate });
  };

  const setLocked = (songKey, locked) => {
    if (!songKey) return Promise.resolve(null);
    return putSong(songKey, { locked: locked ? true : undefined }, { updateLru: false, allowCreate: Boolean(locked) });
  };

  const setRecalibrate = (songKey, flag) => {
    if (!songKey) return Promise.resolve(null);
    return putSong(songKey, { recal: flag ? 1 : undefined }, { updateLru: false, allowCreate: Boolean(flag) });
  };

  const forgetDecision = (songKey) => enqueueWrite(async () => {
    const entry = await getSongRaw(songKey);
    if (!entry) return;
    delete entry.d;
    delete entry.u;
    delete entry.locked;
    delete entry.recal;
    if (Object.keys(entry).length === 0) {
      await storage.delete?.(`${SONG_PREFIX}${songKey}`);
      await removeFromIndexUnsafe(songKey);
      return;
    }
    await safeSet(`${SONG_PREFIX}${songKey}`, entry);
  });

  const clearAllSongs = () => enqueueWrite(async () => {
    const keys = await loadIndex();
    await Promise.all(keys.map((songKey) => storage.delete?.(`${SONG_PREFIX}${songKey}`)));
    index = [];
    await safeSet(INDEX_KEY, []);
  });

  // ------------------------------------------------------------ casting & mode profiles

  const getCasting = async () => {
    const raw = await storage.get('casting');
    const strategy = VALID_STRATEGIES.includes(raw?.strategy) ? raw.strategy : 'balanced';
    const prefs = raw?.prefs && typeof raw.prefs === 'object' ? { ...raw.prefs } : {};
    return { strategy, prefs };
  };

  const saveCasting = (casting) => enqueueWrite(async () => {
    const normalized = {
      strategy: VALID_STRATEGIES.includes(casting?.strategy) ? casting.strategy : 'balanced',
      prefs: casting?.prefs && typeof casting.prefs === 'object' ? casting.prefs : {},
    };
    await safeSet('casting', normalized);
    return normalized;
  });

  const getModeProfiles = async () => {
    const raw = await storage.get('modeProfiles');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {};
  };

  const saveModeProfiles = (profiles) => enqueueWrite(async () => {
    const entries = Object.entries(profiles && typeof profiles === 'object' ? profiles : {});
    if (entries.length > MAX_MODE_PROFILES) {
      entries.sort((a, b) => (Number(b[1]?.at) || 0) - (Number(a[1]?.at) || 0));
      entries.length = MAX_MODE_PROFILES;
    }
    const capped = Object.fromEntries(entries);
    await safeSet('modeProfiles', capped);
    return capped;
  });

  // ------------------------------------------------------------ recentModes, taste, snapshot, stats, compat

  const getRecentModesRaw = async () => {
    const stored = await storage.get(RECENT_KEY);
    if (Array.isArray(stored)) return stored.filter(Boolean).slice(0, MAX_RECENT_MODES);
    const legacy = await storage.get(LEGACY_RECENT_KEY);
    return Array.isArray(legacy) ? legacy.filter(Boolean).slice(0, MAX_RECENT_MODES) : [];
  };

  const getRecentModes = async () => {
    await writeChain;
    return getRecentModesRaw();
  };

  const getLastRecentSongRaw = async () => {
    const raw = await storage.get(RECENT_OWNER_KEY);
    if (!raw || typeof raw !== 'object' || typeof raw.key !== 'string' || !raw.key) return null;
    return { key: raw.key, ta: String(raw.ta ?? '') };
  };

  const getLastRecentSong = async () => {
    await writeChain;
    return getLastRecentSongRaw();
  };

  const normalizeRecentOwner = (owner) => (owner && typeof owner === 'object' && typeof owner.key === 'string' && owner.key
    ? { key: owner.key, ta: String(owner.ta ?? '') }
    : null);

  const pushRecentMode = (modeId, owner = undefined) => enqueueWrite(async () => {
    const cur = await getRecentModesRaw();
    if (!modeId) return cur;
    const next = [modeId, ...cur.filter((id) => id !== modeId)].slice(0, MAX_RECENT_MODES);
    await safeSet(RECENT_KEY, next);
    if (owner !== undefined) await safeSet(RECENT_OWNER_KEY, normalizeRecentOwner(owner));
    return next;
  });

  const setRecentModes = (modes, owner = undefined) => enqueueWrite(async () => {
    const deduped = [];
    for (const id of Array.isArray(modes) ? modes : []) {
      if (typeof id === 'string' && id && !deduped.includes(id)) deduped.push(id);
      if (deduped.length >= MAX_RECENT_MODES) break;
    }
    await safeSet(RECENT_KEY, deduped);
    if (owner !== undefined) await safeSet(RECENT_OWNER_KEY, normalizeRecentOwner(owner));
    return deduped;
  });

  const getTaste = async () => (await storage.get('taste')) ?? null;
  const saveTaste = (taste) => enqueueWrite(async () => { await safeSet('taste', taste); return taste; });

  const getSnapshot = async () => (await storage.get('snapshot')) ?? null;
  const saveSnapshot = (snap) => enqueueWrite(async () => { await safeSet('snapshot', snap); return snap; });
  const clearSnapshot = () => enqueueWrite(async () => { await safeSet('snapshot', null); });

  const getStatsRaw = async () => ({
    calls: 0,
    input: 0,
    output: 0,
    cached: 0,
    cost: 0,
    ...((await storage.get('stats')) ?? {}),
  });

  const getStats = async () => {
    await writeChain;
    return getStatsRaw();
  };

  const addStats = (delta) => enqueueWrite(async () => {
    const cur = await getStatsRaw();
    const next = {
      calls: cur.calls + (Number(delta?.calls) || 0),
      input: cur.input + (Number(delta?.input) || 0),
      output: cur.output + (Number(delta?.output) || 0),
      cached: cur.cached + (Number(delta?.cached) || 0),
      cost: cur.cost + (Number(delta?.cost) || 0),
    };
    await safeSet('stats', next);
    return next;
  });

  const getCompat = async (compatKey) => (await storage.get(compatKey)) ?? {};
  const saveCompat = (compatKey, compat) => enqueueWrite(async () => { await safeSet(compatKey, compat); return compat; });

  return {
    get: (key) => storage.get(key),
    set: (key, value) => enqueueWrite(() => safeSet(key, value)),
    getSong,
    deleteSong,
    saveBrief: (songKey, brief) => putSong(songKey, { b: compactBrief(brief), bAt: Date.now() }),
    saveDecision,
    saveUserChoice,
    forgetDecision,
    saveAudio,
    setLocked,
    setRecalibrate,
    getCasting,
    saveCasting,
    getModeProfiles,
    saveModeProfiles,
    getRecentModes,
    getLastRecentSong,
    pushRecentMode,
    setRecentModes,
    getTaste,
    saveTaste,
    getSnapshot,
    saveSnapshot,
    clearSnapshot,
    getStats,
    addStats,
    getCompat,
    saveCompat,
    clearAllSongs,
    count: async () => { await writeChain; return (await loadIndex()).length; },
    keys: async () => { await writeChain; return [...(await loadIndex())]; },
    compactBrief,
    compactAudio,
  };
};
