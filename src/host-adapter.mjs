// Host adapter for Folium 2.x (backward-compatible with Folium >= 1.8).
// Uses public `folium.visualizer` exclusively, passes dynamic `tuning` and
// `beatEffects` (with `parts`) schemas through, supports Folium 2.1
// `animationIntensity` (with startup main-context deferral), diffs every write
// to preserve rate-limit budget, and records on-demand lazy snapshots with
// rate-limit retry on `restore()`.

import { EFFECT_DEFAULT, gatesFor, gateSatisfied, isInertValue, sanitizeParams, sanitizeEffects } from './params.mjs';

const WRITE_GAP_MS = 1100;
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const refusal = (result) => (result?.reason === 'rate-limited' ? '写得太频繁，被 Folia 限流' : `Folia 没有接受（${result?.reason ?? 'unknown'}）`);

/** True when the host implements Folium >= 2.0 or 1.8+ and exposes `folium.visualizer`. */
export const isHostSupported = (folium) => {
  const major = Number(folium?.host?.folium?.major ?? 0);
  const minor = Number(folium?.host?.folium?.minor ?? 0);
  return (major >= 2 || (major === 1 && minor >= 8)) && Boolean(folium?.visualizer);
};

export const createHostAdapter = (folium) => {
  const vis = () => (isHostSupported(folium) ? folium.visualizer : null);
  const read = (fn, fallback) => {
    try {
      const v = vis();
      return v ? fn(v) : fallback;
    } catch {
      return fallback;
    }
  };

  const available = () => Boolean(vis());
  const capabilities = () => {
    const v = vis();
    return {
      animationIntensity: typeof v?.getAnimationIntensity === 'function' && typeof v?.setAnimationIntensity === 'function',
      pickFile: typeof folium?.ui?.pickFile === 'function',
      analysis: typeof folium?.analysis?.getBeats === 'function',
    };
  };

  const modeInfos = () => read((v) => v.listModes(), []);
  const infoOf = (mode) => modeInfos().find((info) => info.id === mode) ?? null;

  /** Live builtin + mod modes in picker order, with dynamic tuning and beatEffects schemas. */
  const listModes = () => modeInfos().map((info) => ({
    id: info.id,
    label: info.label || info.id,
    kind: info.kind ?? (String(info.id).startsWith('mod:') ? 'mod' : 'builtin'),
    tuning: info.tuning ?? {},
    beatEffects: info.beatEffects ?? [],
  }));

  const getMode = () => read((v) => v.getMode(), null);
  const getParams = (mode) => read((v) => v.getTuning(mode), null);

  const setMode = (mode) => {
    const v = vis();
    if (!v) return false;
    try {
      if (v.getMode() === mode) return false;
      const result = v.setMode(mode);
      if (!result?.ok) return false;
      return true;
    } catch (error) {
      folium?.log?.warn?.('切换模式失败', { mode, message: String(error?.message ?? error) });
      return false;
    }
  };

  const fitToHost = (schema, patch) => Object.fromEntries(
    Object.entries(patch ?? {}).filter(([key, value]) => {
      const info = schema?.[key];
      if (info?.type === 'number') return typeof value === 'number' && Number.isFinite(value);
      if (info?.type === 'boolean') return typeof value === 'boolean';
      if (info?.type === 'choice') return Array.isArray(info.options) && info.options.includes(value);
      return false;
    }),
  );

  const setParams = (mode, rawParams) => {
    const v = vis();
    const info = infoOf(mode);
    const schema = info?.tuning ?? {};
    if (!v || Object.keys(schema).length === 0) return { written: {}, notes: [] };

    const patch = sanitizeParams(mode, rawParams, schema);
    const current = getParams(mode);
    const notes = [];

    for (const [key, value] of Object.entries({ ...patch })) {
      if (isInertValue(schema[key], value)) continue;
      for (const gate of gatesFor(mode, key)) {
        if (!(gate.key in schema)) continue;
        const merged = { ...(current ?? {}), ...patch };
        if (gateSatisfied(merged, gate)) continue;
        if (Object.prototype.hasOwnProperty.call(patch, gate.key)) {
          delete patch[key];
          notes.push(`${key} 被 ${gate.key} 挡住，未写入`);
          break;
        }
        patch[gate.key] = gate.setTo ?? gate.mustBe;
        notes.push(`${key} 需要 ${gate.key}，已一并打开`);
      }
    }

    const fitted = fitToHost(schema, patch);
    for (const key of Object.keys(patch)) {
      if (!(key in fitted)) notes.push(`${key} 不在 Folia 开放给模组的参数里，跳过`);
    }
    const diffed = Object.fromEntries(
      Object.entries(fitted).filter(([key, value]) => !current || current[key] !== value),
    );
    if (Object.keys(diffed).length === 0) return { written: {}, notes };

    let result;
    try {
      result = v.setTuning(mode, diffed);
    } catch (error) {
      return { written: {}, notes: [...notes, `参数写入出错：${String(error?.message ?? error)}`] };
    }
    if (!result?.ok) return { written: {}, notes: [...notes, `参数没写进去：${refusal(result)}`] };
    const written = {};
    for (const key of Object.keys(diffed)) {
      if (key in (result.tuning ?? {})) written[key] = result.tuning[key];
    }
    return { written, notes };
  };

  // ------------------------------------------------------------ beat effects

  const getBeatEffects = () => read((v) => v.getBeatEffects(), null);
  const beatMode = () => getBeatEffects()?.smartBeat ?? null;

  /** Dynamic beatEffect descriptors declared by `mode` on the host. */
  const listBeatEffects = (mode) => infoOf(mode)?.beatEffects ?? [];

  const effectInfoOf = (id) => {
    for (const info of modeInfos()) {
      const hit = (info.beatEffects ?? []).find((effect) => effect.id === id);
      if (hit) return hit;
    }
    return null;
  };

  const effectState = (id) => {
    const effect = getBeatEffects()?.effects?.find((item) => item.id === id);
    const declaredParts = effectInfoOf(id)?.parts ?? [];
    const hasParts = declaredParts.length > 0 || Object.keys(effect?.parts ?? {}).length > 0;
    if (hasParts) {
      const parts = {};
      for (const part of declaredParts) parts[part.key] = 1;
      for (const [partKey, partVal] of Object.entries(effect?.parts ?? {})) {
        if (declaredParts.length === 0 || declaredParts.some((p) => p.key === partKey)) parts[partKey] = partVal;
      }
      return { on: effect?.on ?? EFFECT_DEFAULT.on, parts };
    }
    return { on: effect?.on ?? EFFECT_DEFAULT.on, strength: effect?.strength ?? EFFECT_DEFAULT.strength };
  };

  const partsDiffer = (nowParts = {}, nextParts = {}) => (
    Object.entries(nextParts).some(([key, val]) => nowParts[key] !== val)
  );

  const setBeatEffects = (mode, rawEffects) => {
    const v = vis();
    if (!v) return {};
    const descriptors = listBeatEffects(mode);
    const cleaned = sanitizeEffects(mode, rawEffects, descriptors);
    const patch = {};

    for (const [id, value] of Object.entries(cleaned)) {
      const now = effectState(id);
      const nextOn = value.on ?? now.on;
      if (now.parts) {
        const nextParts = value.parts ?? {};
        const changedParts = partsDiffer(now.parts, nextParts);
        if (nextOn !== now.on || changedParts) {
          patch[id] = {
            on: nextOn,
            ...(Object.keys(nextParts).length > 0 ? { parts: nextParts } : {}),
          };
        }
      } else {
        const nextStrength = value.strength ?? now.strength;
        if (nextOn !== now.on || nextStrength !== now.strength) {
          patch[id] = { on: nextOn, strength: nextStrength };
        }
      }
    }

    if (Object.keys(patch).length === 0) return {};
    let result;
    try {
      result = v.setBeatEffects(patch);
    } catch {
      return {};
    }
    if (!result?.ok) return {};

    const out = {};
    for (const effect of result.state?.effects ?? []) {
      if (!patch[effect.id]) continue;
      if (patch[effect.id].parts || Object.keys(effect.parts ?? {}).length > 0) {
        out[effect.id] = { on: effect.on, parts: { ...(effect.parts ?? {}) } };
      } else {
        out[effect.id] = { on: effect.on, strength: effect.strength };
      }
    }
    return out;
  };

  // ------------------------------------------------------------ animationIntensity

  const getAnimationIntensity = () => {
    if (!capabilities().animationIntensity) return 'normal';
    const value = read((v) => v.getAnimationIntensity(), 'normal');
    return VALID_INTENSITIES.includes(value) ? value : 'normal';
  };

  const setAnimationIntensity = (value) => {
    if (!VALID_INTENSITIES.includes(value) || !capabilities().animationIntensity) return false;
    const v = vis();
    if (!v || getAnimationIntensity() === value) return false;
    try {
      const result = v.setAnimationIntensity(value);
      if (!result?.ok) {
        if (String(result?.reason ?? '').includes('visualizer-unavailable-in-main-context')) {
          return { ok: false, deferred: true };
        }
        return false;
      }
      return true;
    } catch (error) {
      if (String(error?.message ?? error).includes('visualizer-unavailable-in-main-context')) {
        return { ok: false, deferred: true };
      }
      return false;
    }
  };

  // ------------------------------------------------------------ lazy snapshot & restore

  /** Captures only the keys about to be modified for the first time, keeping storage tiny. */
  const ensureLazySnapshot = async (store, {
    mode = false,
    initialMode = null,
    tuningMode = null,
    fxIds = [],
    intensity = false,
    initialIntensity = null,
  } = {}) => {
    if (!vis() || !store) return null;
    const existing = await store.get('snapshot');
    const snap = {
      v: 2,
      ...(existing ?? {}),
      tunings: { ...(existing?.tunings ?? {}) },
      effects: { ...(existing?.effects ?? {}) },
    };
    let dirty = false;

    if (mode && snap.mode === undefined) {
      const cur = initialMode ?? getMode();
      if (cur) {
        snap.mode = cur;
        dirty = true;
      }
    }
    if (intensity && snap.intensity === undefined && capabilities().animationIntensity) {
      const curIntensity = VALID_INTENSITIES.includes(initialIntensity) ? initialIntensity : getAnimationIntensity();
      snap.intensity = curIntensity;
      dirty = true;
    }
    if (tuningMode && !(tuningMode in snap.tunings)) {
      const info = infoOf(tuningMode);
      if (info && Object.keys(info.tuning ?? {}).length > 0) {
        const curTuning = getParams(tuningMode);
        if (curTuning) {
          snap.tunings[tuningMode] = { ...curTuning };
          dirty = true;
        }
      }
    }
    for (const id of fxIds ?? []) {
      if (id && !(id in snap.effects)) {
        snap.effects[id] = effectState(id);
        dirty = true;
      }
    }

    if (dirty) await store.set('snapshot', snap);
    return snap;
  };

  const snapshot = () => {
    if (!vis()) return null;
    const curMode = getMode();
    const tunings = {};
    if (curMode && Object.keys(infoOf(curMode)?.tuning ?? {}).length > 0) {
      const curTuning = getParams(curMode);
      if (curTuning) tunings[curMode] = { ...curTuning };
    }
    return {
      v: 2,
      mode: curMode,
      ...(capabilities().animationIntensity ? { intensity: getAnimationIntensity() } : {}),
      tunings,
      effects: {},
    };
  };

  const writeWithRateLimitRetry = async (fn) => {
    try {
      let res = fn();
      if (res && res.ok === false && res.reason === 'rate-limited') {
        await sleep(WRITE_GAP_MS);
        res = fn();
      }
      return Boolean(res?.ok);
    } catch {
      return false;
    }
  };

  const restore = async (saved) => {
    const v = vis();
    if (!saved || !v) return false;
    let allOk = true;

    let tuningWrites = 0;
    for (const [mode, savedTuning] of Object.entries(saved.tunings ?? {})) {
      const info = infoOf(mode);
      if (!info || Object.keys(info.tuning ?? {}).length === 0) continue;
      const now = getParams(mode);
      if (!now) continue;
      const diff = Object.fromEntries(
        Object.entries(savedTuning ?? {}).filter(([key, value]) => now[key] !== value),
      );
      const patch = fitToHost(info.tuning, diff);
      if (Object.keys(patch).length === 0) continue;
      if (tuningWrites > 0) await sleep(WRITE_GAP_MS);
      const ok = await writeWithRateLimitRetry(() => v.setTuning(mode, patch));
      if (!ok) allOk = false;
      tuningWrites += 1;
    }

    const effectsPatch = {};
    for (const [id, savedFx] of Object.entries(saved.effects ?? {})) {
      if (!savedFx) continue;
      const now = effectState(id);
      if (now.parts) {
        if (savedFx.parts) {
          if (now.on !== savedFx.on || partsDiffer(now.parts ?? {}, savedFx.parts)) {
            effectsPatch[id] = { on: savedFx.on, parts: { ...savedFx.parts } };
          }
        } else if (typeof savedFx.on === 'boolean' && now.on !== savedFx.on) {
          // [P2-1] 1.1.0 snapshot stored `{ on, strength }` for an effect that now declares `parts`: restore `on` only!
          effectsPatch[id] = { on: savedFx.on };
        }
      } else if (!savedFx.parts && (now.on !== savedFx.on || now.strength !== savedFx.strength)) {
        effectsPatch[id] = { on: savedFx.on, strength: savedFx.strength };
      }
    }
    if (Object.keys(effectsPatch).length > 0) {
      const ok = await writeWithRateLimitRetry(() => v.setBeatEffects(effectsPatch));
      if (!ok) allOk = false;
    }

    if (saved.intensity && VALID_INTENSITIES.includes(saved.intensity) && capabilities().animationIntensity) {
      if (getAnimationIntensity() !== saved.intensity) {
        const ok = await writeWithRateLimitRetry(() => v.setAnimationIntensity(saved.intensity));
        if (!ok) allOk = false;
      }
    }
    if (saved.mode && infoOf(saved.mode)) {
      if (getMode() !== saved.mode) {
        const ok = await writeWithRateLimitRetry(() => v.setMode(saved.mode));
        if (!ok) allOk = false;
      }
    }
    return allOk;
  };

  const shows = (mode, params, effects, intensity = null) => {
    if (getMode() !== mode) return false;
    if (intensity && capabilities().animationIntensity && getAnimationIntensity() !== intensity) return false;
    const descriptors = listBeatEffects(mode);
    const fx = sanitizeEffects(mode, effects ?? {}, descriptors);
    const fxShown = Object.entries(fx).every(([id, value]) => {
      const now = effectState(id);
      if (value.on !== undefined && now.on !== value.on) return false;
      if (now.parts) return !partsDiffer(now.parts, value.parts ?? {});
      return value.strength === undefined || now.strength === value.strength;
    });
    if (!fxShown) return false;
    const schema = infoOf(mode)?.tuning ?? {};
    const clean = sanitizeParams(mode, params ?? {}, schema);
    if (Object.keys(clean).length === 0) return true;
    const tuning = getParams(mode);
    return Boolean(tuning) && Object.entries(clean).every(([key, value]) => tuning[key] === value);
  };

  const onModeChanged = (cb) => folium?.events?.on?.('visualizer.modeChanged', ({ mode, origin }) => cb(mode, origin)) ?? (() => {});
  const onAnimationIntensityChanged = (cb) => folium?.events?.on?.('visualizer.animationIntensityChanged', ({ intensity, origin }) => cb(intensity, origin)) ?? (() => {});

  return {
    available,
    capabilities,
    shows,
    infoOf,
    listModes,
    getMode,
    currentMode: getMode,
    getParams,
    readTuning: getParams,
    setMode,
    setParams,
    beatMode,
    listBeatEffects,
    effectState,
    getBeatEffects,
    setBeatEffects,
    setEffects: setBeatEffects,
    getAnimationIntensity,
    setAnimationIntensity,
    snapshot,
    ensureLazySnapshot,
    restore,
    onModeChanged,
    onAnimationIntensityChanged,
    isOwnWrite: (origin) => origin?.kind === 'mod' && origin.modId === folium?.modId,
  };
};
