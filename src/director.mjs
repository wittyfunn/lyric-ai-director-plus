// Dual-core AI lyric stage director state machine (v2.0.1):
//   - Line-boundary `isSafeMoment` + 8s forced timeout fallback + `applyToken`
//     decoupled from global `busy` (waiting for a gap never blocks buttons or prefetch).
//   - Minimalist 3-state remembered-song anti-repeat routing (`locked` / preferred /
//     0-cost slide to guarded `altMode + altParams` or snapshot-reset local substitute),
//     isolated per song via `current.priorRecent`.
//   - Independent dimension yielding (`userOverrodeMode` vs `userOverrodeIntensity`)
//     with startup grace-period protection and first-theme deferred intensity write.
//   - Instant non-blocking `chooseMode` with `manualTuneEpoch` + `AbortController`,
//     plus WYSIWYL locking on anti-repeat swaps.
//   - Dual-layer audio perception (`folium.analysis` + `stageLayers` probe + post-listen `recal`).
//   - Silent background batch recognition of unknown third-party mods (`describeMods`).

import { buildSongContext, cleanLines, songKeyOf, songTitleArtistOf, isSameTrackIdentity } from './song-context.mjs';
import { buildBriefMessages, parseBrief, buildDecideMessages, parseDecision, buildManualTuneMessages } from './prompts.mjs';
import { rankModes, inferSongAxes, pickTopCandidates } from './ranker.mjs';
import { sanitizeParams, sanitizeEffects } from './params.mjs';
import { createModeCatalog } from './mode-catalog.mjs';
import { readHostAnalysis, createAudioProbe, detectContradiction, summarizeAudioFingerprint } from './audio-probe.mjs';
import { parseLegacyData, pickAndReadLegacyFile, mergeLegacyIntoStore } from './import.mjs';
import { chatJson, testConnection } from './llm.mjs';
import { addFeedback, briefPrint, describeItem, emptyTaste, normalizeTaste, similarExamples, tasteBias, tasteSummary } from './taste.mjs';
import { baseUrlFor, isLocalUrl, normalizeServiceEndpoint, thinkingMethodFor, THINKING_OFF } from './providers.mjs';
import { createCredentialManager } from './credentials.mjs';

const LYRICS_WAIT_MS = 5000;
const DEFAULT_MAX_SAFE_WAIT_MS = 8000;
const DEFAULT_USER_GRACE_MS = 2000;
const DEFAULT_SETTLE_MS = 8000;
const SAFE_POLL_MS = 120;
const CACHED_PRICE_RATIO = 0.1;
const DESCRIBE_BATCH_SIZE = 15;
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const SETUP_PAUSE_PHASES = ['no-key', 'no-config', 'auth-pending', 'insecure-url', 'invalid-url'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const abortErr = () => Object.assign(new Error('请求已取消'), { name: 'AbortError', aborted: true });
const raceSleep = (ms, signal) => new Promise((resolve) => {
  if (!signal) {
    setTimeout(resolve, ms);
    return;
  }
  if (signal.aborted) {
    resolve();
    return;
  }
  const onAbort = () => {
    clearTimeout(timer);
    resolve();
  };
  const timer = setTimeout(() => {
    signal.removeEventListener?.('abort', onAbort);
    resolve();
  }, ms);
  signal.addEventListener?.('abort', onAbort, { once: true });
});
const raceAbort = (promise, signal) => {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortErr());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortErr());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (val) => { signal.removeEventListener('abort', onAbort); resolve(val); },
      (err) => { signal.removeEventListener('abort', onAbort); reject(err); },
    );
  });
};

export const isSafeMoment = (lines, pos) => {
  const timed = (Array.isArray(lines) ? lines : [])
    .filter((line) => Number.isFinite(line?.startTime) && Number.isFinite(line?.endTime))
    .sort((a, b) => a.startTime - b.startTime);
  if (timed.length === 0) return true;
  if (pos <= timed[0].startTime - 0.3) return true;
  if (pos >= timed[timed.length - 1].endTime) return true;
  for (let i = 0; i < timed.length - 1; i += 1) {
    if (pos >= timed[i].endTime && pos <= timed[i + 1].startTime + 0.35) return true;
  }
  return false;
};

const clampIntensityByAxes = (intensity, songAxes) => {
  let val = VALID_INTENSITIES.includes(intensity) ? intensity : 'normal';
  if ((songAxes.pace === 'static' || songAxes.valence === 'melancholic') && songAxes.pace !== 'dynamic' && val === 'chaotic') {
    val = 'normal';
  }
  if (songAxes.pace === 'dynamic' && val === 'calm') {
    val = 'normal';
  }
  return val;
};

export const createDirector = ({
  folium,
  host,
  store,
  settings,
  modeCatalog = null,
  audioProbe = null,
  onChange = null,
  maxSafeWaitMs = DEFAULT_MAX_SAFE_WAIT_MS,
  userChangeGraceMs = DEFAULT_USER_GRACE_MS,
  settleMs = DEFAULT_SETTLE_MS,
}) => {
  const log = folium.log;
  const renderListeners = new Set();
  const catalog = modeCatalog ?? createModeCatalog(store);
  const credentials = createCredentialManager({ folium, store });
  let lastObservedEndpointKey = null;

  let generation = 0;
  let applyToken = 0;
  let manualTuneEpoch = 0;
  let manualTuneAbort = null;
  let decideAbort = null;
  let prepareAbort = null;
  let describeAbort = null;
  let disposed = false;
  let themeReady = false;
  let pendingIntensity = null; // { key, value }

  let current = null;
  let next = null;
  let busy = null;
  let describingMods = false;
  let lastLyrics = { key: null, lines: [] };
  let lastTheme = { theme: null, at: 0 };
  let totals = { calls: 0, input: 0, output: 0, cached: 0, cost: 0 };
  let recentModes = [];
  let lastRecentSong = null;
  let taste = emptyTaste();
  let settleTimer = null;
  let prepareTimer = null;

  const safeToast = (msg, opts) => {
    try {
      folium.ui?.toast?.(msg, opts);
    } catch {
      // UI may not be mounted during early startup window.
    }
  };

  const emit = () => {
    try {
      onChange?.();
    } catch (error) {
      log?.warn?.('面板刷新出错', { message: String(error?.message ?? error) });
    }
    for (const listener of renderListeners) {
      try {
        listener();
      } catch (error) {
        log?.warn?.('面板监听回调出错', { message: String(error?.message ?? error) });
      }
    }
  };

  const setPhase = (target, phase, message = '') => {
    if (!target) return;
    target.phase = phase;
    target.message = message;
    if (target === current || target === next) emit();
  };

  const shouldFlagRecalibrate = (brief, decision, fp) => {
    if (!fp) return false;
    const briefPace = brief ? inferSongAxes(brief, null).pace : null;
    if (briefPace && detectContradiction(briefPace, fp)) return true;
    // [P1-4] Catch `medium` brief songs ("丧词炸曲") that picked a static mode or calm intensity when real audio is dynamic!
    if (fp.ph === 'd' && decision?.mode) {
      const pickedProfile = catalog.profileOf(decision.mode);
      if (pickedProfile?.pace === 'static' || decision.intensity === 'calm') return true;
    }
    return false;
  };

  const probe = audioProbe ?? createAudioProbe({
    enabled: () => settings().audioProbe !== false,
    onCollectingStart: () => emit(),
    onFingerprintReady: (songKey, fp) => {
      (async () => {
        const values = settings();
        const isCurrentInstrumental = current?.key === songKey && current?.instrumental;
        const existing = await store.getSong(songKey);
        const hasPersistedSong = Boolean(existing?.b || existing?.d || existing?.u);

        // [P1-6] Never create permanent orphan `song:*` records for instrumental tracks or when `remember` is turned off.
        if (!isCurrentInstrumental && (values.remember || hasPersistedSong)) {
          await store.saveAudio(songKey, fp, { allowCreate: Boolean(values.remember) });
          const freshEntry = await store.getSong(songKey);
          const activeBrief = freshEntry?.b ?? (current?.key === songKey ? current?.brief : null);
          const activeDecision = freshEntry?.u ?? freshEntry?.d ?? (current?.key === songKey ? current?.decision : null);
          const alreadyCalibrated = current?.key === songKey && current?.usedRealAudio;
          if (!alreadyCalibrated && shouldFlagRecalibrate(activeBrief, activeDecision, fp)) {
            await store.setRecalibrate(songKey, true);
            if (current?.key === songKey) current.pendingRecal = true;
          }
        }
        if (current?.key === songKey) {
          current.audioFp = fp;
          emit();
        }
      })().catch(() => {});
    },
  });

  const syncCatalogModes = () => {
    const modes = host.listModes();
    catalog.syncLiveModes(modes);
    return modes;
  };

  const nameOf = (modeId) => catalog.labelOf(modeId);
  const pureMusicDetector = () => (typeof folium?.lyrics?.isPureMusicText === 'function' ? (t) => folium.lyrics.isPureMusicText(t) : null);
  const beatFxOn = () => settings().beatFx !== false && ['on', 'cached'].includes(host.beatMode());

  // [P1-5 + Defense B] Single-slot per-song recentModes update bound to `lastRecentSong` owner identity
  const recordSongRecentMode = async (target, modeId) => {
    if (!modeId) return;
    const base = Array.isArray(target?.priorRecent) ? target.priorRecent : recentModes;
    const nextRecent = [modeId, ...base.filter((id) => id !== modeId)].slice(0, 4);
    const owner = target?.key
      ? { key: target.key, ta: target.ta || songTitleArtistOf(target.song) }
      : undefined;
    if (owner) lastRecentSong = owner;
    if (typeof store.setRecentModes === 'function') {
      recentModes = await store.setRecentModes(nextRecent, owner).catch(() => nextRecent);
    } else {
      recentModes = await store.pushRecentMode(modeId, owner).catch(() => nextRecent);
    }
  };

  // ------------------------------------------------------------ accounting & LLM

  const costOf = (usage) => {
    const values = settings();
    const fresh = Math.max(0, usage.input - usage.cached);
    return (fresh * values.priceIn + usage.cached * values.priceIn * CACHED_PRICE_RATIO + usage.output * values.priceOut) / 1e6;
  };

  const account = async (songJob, usage) => {
    const cost = costOf(usage);
    for (const target of [songJob?.usage, totals].filter(Boolean)) {
      target.calls += 1;
      target.input += usage.input;
      target.output += usage.output;
      target.cached += usage.cached;
      target.cost += cost;
    }
    await store.set('stats', totals).catch(() => {});
  };

  const endpoint = async ({ allowEmptyModel = false, forManualTest = false } = {}) => {
    const values = settings();
    const rawBaseUrl = baseUrlFor(values);
    const norm = normalizeServiceEndpoint(rawBaseUrl);
    if (!norm.ok) {
      await credentials.inspectEndpoint(rawBaseUrl);
      throw Object.assign(new Error(norm.reason), { code: norm.code });
    }
    if (!allowEmptyModel && !values.model) {
      await credentials.inspectEndpoint(rawBaseUrl);
      throw Object.assign(new Error('还没有填写模型名（可以先点“测试连接”看看有哪些）'), { code: 'no-config' });
    }
    const auth = await credentials.inspectEndpoint(rawBaseUrl, { forManualTest });
    if (!auth.ok) {
      throw Object.assign(new Error(auth.message), { code: auth.code });
    }
    const method = thinkingMethodFor({ method: values.thinking, provider: values.provider, url: norm.endpointKey });
    const compatKey = `compat:${norm.endpointKey}|${values.model}`;
    return {
      fetch: credentials.createBoundFetch(norm, auth),
      baseUrl: norm.requestBaseUrl,
      apiKey: auth.apiKey,
      boundEndpointKey: auth.boundEndpointKey,
      authMode: auth.authMode,
      model: values.model,
      temperature: values.temperature,
      thinkingFields: THINKING_OFF[method] ?? {},
      compatKey,
      compat: values.model ? await store.getCompat(compatKey) : {},
    };
  };

  const rememberCompat = async (config, compat) => {
    if (JSON.stringify(compat) !== JSON.stringify(config.compat)) {
      await store.saveCompat(config.compatKey, compat).catch(() => {});
    }
  };

  const callModelMessages = async (target, messages, signal = null) => {
    const config = await endpoint();
    const result = await chatJson({ ...config, messages, signal });
    await rememberCompat(config, result.compat);
    if (result.thought && target) target.thought = true;
    await account(target, result.usage);
    return result;
  };

  // ------------------------------------------------------------ silent mod description

  const abortCurrentDecision = () => {
    decideAbort?.abort();
    decideAbort = null;
    busy = null;
  };

  const abortDescribeMods = () => {
    describeAbort?.abort();
    describeAbort = null;
  };

  const redescribeMods = async ({ force = false, silent = false } = {}) => {
    if (describingMods || disposed) return '正在认识模组中…';
    const liveModes = syncCatalogModes();
    if (force) await catalog.clearGeneratedProfiles();
    const unknown = catalog.listUnprofiledModes(liveModes);
    if (unknown.length === 0) return '当前安装的模组都已认识';

    abortDescribeMods();
    const controller = new AbortController();
    describeAbort = controller;
    describingMods = true;
    emit();
    let recognized = 0;
    try {
      for (let i = 0; i < unknown.length; i += DESCRIBE_BATCH_SIZE) {
        if (disposed || controller.signal.aborted) break;
        const batch = unknown.slice(i, i + DESCRIBE_BATCH_SIZE);
        const prompt = catalog.buildDescribePrompt(batch);
        const { json } = await callModelMessages(null, [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ], controller.signal);
        if (controller.signal.aborted) break;
        const parsed = catalog.parseDescribeResponse(json, batch);
        recognized += Object.keys(parsed).length;
        if (Object.keys(parsed).length > 0) await catalog.saveGeneratedProfiles(parsed);
      }
      if (controller.signal.aborted) return null;
      if (current?.brief) current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);
      return `已认识 ${recognized} 个新模组`;
    } catch (error) {
      const isAbort = controller.signal.aborted || error?.aborted || error?.name === 'AbortError';
      if (!silent && !isAbort) throw error;
      log?.info?.('后台静默认识新模组跳过', { message: String(error?.message ?? error) });
      return null;
    } finally {
      if (describeAbort === controller) describeAbort = null;
      describingMods = false;
      emit();
    }
  };

  const maybeBackgroundDescribeMods = () => {
    if (disposed || describingMods || settings().describeMods === false) return;
    const unknown = catalog.listUnprofiledModes(syncCatalogModes());
    if (unknown.length === 0) return;
    endpoint()
      .then(() => redescribeMods({ force: false, silent: true }))
      .catch(() => {});
  };

  // ------------------------------------------------------------ lyrics & ranking helpers

  const lyricsFor = async (song, key, gen, signal = null) => {
    const until = performance.now() + LYRICS_WAIT_MS;
    while (performance.now() < until) {
      if (signal?.aborted) throw abortErr();
      if (gen !== generation || disposed) return null;
      if (lastLyrics.key === key) return lastLyrics.lines;
      await raceSleep(120, signal);
    }
    if (signal?.aborted) throw abortErr();
    if (gen !== generation || disposed) return null;
    if (lastLyrics.key === key) return lastLyrics.lines;
    if (songKeyOf(folium.playback.getState().song) === key) {
      const onScreen = folium.lyrics.getLines();
      if (onScreen.length > 0) return onScreen;
    }
    if (song?.ref && typeof folium.omni?.getLyrics === 'function') {
      if (signal?.aborted) throw abortErr();
      try {
        const fetched = await raceAbort(folium.omni.getLyrics(song), signal);
        if (signal?.aborted) throw abortErr();
        if (fetched?.lines?.length > 0) return fetched.lines;
      } catch (error) {
        if (error?.name === 'AbortError' || error?.aborted || signal?.aborted) throw abortErr();
        log?.info?.('在线歌词也拿不到，按无歌词处理', { message: String(error?.code ?? error?.message ?? error) });
      }
    }
    return [];
  };

  const summaryText = () => {
    const { liked, disliked } = tasteSummary(taste);
    const parts = [];
    if (liked.length) parts.push(`常主动选 ${liked.map((item) => nameOf(item.mode)).join('、')}`);
    if (disliked.length) parts.push(`常否掉 ${disliked.map((item) => nameOf(item.mode)).join('、')}`);
    return parts.join('；');
  };

  const remember = async (target, kind, { from = null, to = null } = {}) => {
    if (!settings().learnTaste || !target?.brief || !target.key) return false;
    taste = addFeedback(taste, { k: target.key, t: target.song?.title ?? '', ...briefPrint(target.brief), kind, from, to });
    await store.saveTaste(taste).catch(() => {});
    emit();
    return true;
  };

  const aiPickOf = (target) => (target?.decision && !['user-memory'].includes(target.decidedBy) ? target.decision.mode : null);

  const rankForPanel = (brief, audioFp = null, recentBaseline = null) => {
    if (!brief) return null;
    const modes = syncCatalogModes();
    const bias = settings().learnTaste && taste.items.length > 0 ? tasteBias(taste, briefPrint(brief)) : {};
    return rankModes(brief, modes, {
      profileOf: catalog.profileOf,
      isModMode: catalog.isModMode,
      recentModes: Array.isArray(recentBaseline) ? recentBaseline : (current?.priorRecent ?? recentModes),
      tasteBiasMap: bias,
      casting: catalog.getCasting(),
      audioFp,
    }).ranked;
  };

  // ------------------------------------------------------------ applying (decoupled from busy)

  const applyNow = async (target, plan, { skipMode = false, initialMode = null } = {}) => {
    const values = settings();
    const modeInfo = host.infoOf(plan.mode);
    if (!modeInfo) return { switched: false, written: {}, notes: [], fx: {}, intensityApplied: false };

    const willWriteMode = !skipMode && !target?.userOverrodeMode;
    const hasParams = Boolean(plan.params && Object.keys(plan.params).length > 0);
    const willWriteParams = values.applyParams !== false && (hasParams || Boolean(plan.resetFromSnapshot));
    const fxRaw = plan.fx ?? plan.beatEffects ?? {};
    const willWriteFx = beatFxOn() && Object.keys(fxRaw).length > 0;
    const intensityVal = plan.intensity ?? plan.animationIntensity ?? null;
    const willWriteIntensity = values.adjustIntensity !== false
      && !target?.userOverrodeIntensity
      && VALID_INTENSITIES.includes(intensityVal)
      && host.capabilities().animationIntensity;

    // [P1-2] Do not write pre-theme default intensity into snapshot before confirming main-context readiness!
    await host.ensureLazySnapshot(store, {
      mode: willWriteMode || Boolean(initialMode),
      initialMode,
      tuningMode: willWriteParams ? plan.mode : null,
      fxIds: willWriteFx ? Object.keys(fxRaw) : [],
      intensity: willWriteIntensity && themeReady,
    });

    const switched = willWriteMode ? host.setMode(plan.mode) : false;

    let written = {};
    let notes = [];
    if (willWriteParams) {
      if (plan.resetFromSnapshot) {
        const snap = await store.getSnapshot();
        if (snap?.tunings?.[plan.mode]) {
          ({ written, notes } = host.setParams(plan.mode, snap.tunings[plan.mode]));
        }
      } else if (hasParams) {
        ({ written, notes } = host.setParams(plan.mode, plan.params));
      }
    }

    let fx = {};
    if (willWriteFx) {
      fx = host.setBeatEffects(plan.mode, fxRaw);
    }

    let intensityApplied = false;
    if (willWriteIntensity) {
      const preIntensity = host.getAnimationIntensity();
      const res = host.setAnimationIntensity(intensityVal);
      if (res && typeof res === 'object' && res.deferred) {
        // Defer snapshot & intensity write until first real `theme.changed` arrives!
        pendingIntensity = { key: target?.key ?? null, value: intensityVal };
      } else {
        themeReady = true;
        pendingIntensity = null;
        if (res === true) {
          intensityApplied = true;
          await host.ensureLazySnapshot(store, { intensity: true, initialIntensity: preIntensity });
        }
      }
    }

    await recordSongRecentMode(target, plan.mode);
    return { switched, written, notes, fx, intensityApplied };
  };

  const applyWhenSafe = async (gen, target, plan, phaseDone, { manual = false } = {}) => {
    applyToken += 1;
    const myToken = applyToken;
    const rawLines = target.lines ?? (lastLyrics.key === target.key ? lastLyrics.lines : folium.lyrics.getLines());
    const lines = cleanLines(rawLines, pureMusicDetector());
    const deadline = performance.now() + maxSafeWaitMs;
    let waited = false;

    for (;;) {
      if (disposed || gen !== generation || myToken !== applyToken) return false;
      if (!manual && target.userOverrodeMode) return false;
      if (manual && host.getMode() !== plan.mode) return false;

      const { position, song, state } = folium.playback.getState();
      if (!song) return false;

      const wantIntensity = settings().adjustIntensity !== false && !target.userOverrodeIntensity
        ? (plan.intensity ?? plan.animationIntensity ?? null)
        : null;
      if (!plan.resetFromSnapshot && host.shows(plan.mode, settings().applyParams !== false ? plan.params : null, beatFxOn() ? (plan.fx ?? plan.beatEffects) : null, wantIntensity)) {
        break;
      }
      if (state !== 'playing' || isSafeMoment(lines, position) || performance.now() >= deadline) {
        break;
      }
      if (!waited) {
        waited = true;
        setPhase(target, 'waiting-gap', '等句间空隙切换画面');
      }
      const remaining = deadline - performance.now();
      await sleep(Math.min(SAFE_POLL_MS, Math.max(15, remaining)));
    }

    if (disposed || gen !== generation || myToken !== applyToken) return false;
    if (!manual && target.userOverrodeMode) return false;
    if (manual && host.getMode() !== plan.mode) return false;

    const result = await applyNow(target, plan, { skipMode: manual });
    target.applied = { mode: plan.mode, ...result };
    setPhase(target, phaseDone, target.phase === 'waiting-gap' ? '' : target.message);
    return true;
  };

  // ------------------------------------------------------------ manual tuning (epoch-cancellable)

  const tuneManual = async (target, mode, epoch, signal, initialMode = null) => {
    const values = settings();
    const modeInfo = host.infoOf(mode);
    if (initialMode) {
      await host.ensureLazySnapshot(store, { mode: true, initialMode }).catch(() => {});
    }
    if (!values.applyParams || !target?.brief || !modeInfo) return null;
    const tuningKeys = Object.keys(modeInfo.tuning ?? {});
    const fxList = beatFxOn() ? host.listBeatEffects(mode) : [];
    if (tuningKeys.length === 0 && fxList.length === 0) return null;

    const gen = generation;
    setPhase(target, 'tuning', `正在按这首歌调整 ${nameOf(mode)} 的参数`);
    try {
      const profile = catalog.profileOf(modeInfo);
      const audioSummary = target.audioSummary || summarizeAudioFingerprint(target.audioFp);
      const messages = buildManualTuneMessages(target.brief, modeInfo, profile, {
        title: target.song?.title ?? '',
        artist: target.song?.artist ?? '',
        effects: fxList,
        userHint: values.userHint,
        audioSummary,
      });
      const { json } = await callModelMessages(target, messages, signal);

      if (disposed || epoch !== manualTuneEpoch || target.userMode !== mode) return null;
      const tuned = {
        mode,
        params: sanitizeParams(mode, json?.params, modeInfo.tuning),
        fx: beatFxOn() ? sanitizeEffects(mode, json?.beatEffects ?? json?.effects, fxList) : {},
        reason: typeof json?.reason === 'string' ? json.reason.slice(0, 60) : '',
      };
      target.tuned = tuned;
      if (values.remember) await store.saveUserChoice(target.key, mode, tuned).catch(() => {});
      if (gen === generation && epoch === manualTuneEpoch && host.getMode() === mode) {
        await applyWhenSafe(gen, target, tuned, 'user', { manual: true });
        if (epoch === manualTuneEpoch && target === current) {
          setPhase(target, 'user', `已换成 ${nameOf(mode)}，参数已贴合本首歌`);
        }
      }
      return tuned;
    } catch (error) {
      if (error?.name === 'AbortError' || error?.aborted || epoch !== manualTuneEpoch) return null;
      log?.warn?.('手动换模式后调参失败', { message: String(error?.message ?? error) });
      if (target === current && target.userMode === mode) {
        setPhase(target, 'user', `已换成 ${nameOf(mode)}`);
      }
      return null;
    }
  };

  const settleSwitch = async (target) => {
    clearTimeout(settleTimer);
    settleTimer = null;
    if (!target?.userMode || target.tasteRecorded === target.userMode) return;
    const from = aiPickOf(target);
    if (from === target.userMode) return;
    target.tasteRecorded = target.userMode;
    await remember(target, 'switch', { from, to: target.userMode });
    if (target === current && host.getMode() === target.userMode) {
      manualTuneEpoch += 1;
      const myEpoch = manualTuneEpoch;
      manualTuneAbort?.abort();
      manualTuneAbort = new AbortController();
      await tuneManual(target, target.userMode, myEpoch, manualTuneAbort.signal);
    }
  };

  // ------------------------------------------------------------ thinking (Step 1 + Step 2)

  const think = async (job, {
    song,
    key,
    lines,
    durationSeconds,
    theme,
    entry = {},
    force = false,
    rebrief = false,
    recalibrate = false,
    persist = true,
    recent = null,
    avoid = null,
    signal = null,
  }) => {
    const values = settings();
    const recentList = Array.isArray(recent) ? recent : (job?.priorRecent ?? recentModes);
    const hostAudio = values.audioProbe !== false ? await readHostAnalysis(folium, song) : null;
    const audioFp = hostAudio ?? entry?.a ?? null;
    const audioSummary = hostAudio?.summary ?? summarizeAudioFingerprint(audioFp);
    job.audioFp = audioFp;
    job.audioSummary = audioSummary;
    job.usedRealAudio = Boolean(audioFp);

    let brief = !rebrief ? entry?.b : null;
    if (!brief) {
      setPhase(job, 'briefing', '正在理解歌曲气质（第 1 步）');
      const context = buildSongContext({
        song,
        lines,
        durationSeconds,
        theme,
        isPureMusicText: pureMusicDetector(),
        audioSummary,
      });
      const { json } = await callModelMessages(job, buildBriefMessages(context, audioSummary), signal);
      brief = store.compactBrief(parseBrief(json));
      job.instrumental = context.instrumental;
      if (persist && !context.instrumental) await store.saveBrief(key, brief);
    }
    job.brief = brief;

    const liveModes = syncCatalogModes().filter((m) => m.id !== avoid);
    const liveMap = new Map(liveModes.map((m) => [m.id, m]));
    const casting = catalog.getCasting();
    const useTaste = persist && values.learnTaste && taste.items.length > 0;
    const print = briefPrint(brief);

    const rankRes = rankModes(brief, liveModes, {
      profileOf: catalog.profileOf,
      isModMode: catalog.isModMode,
      recentModes: recentList,
      tasteBiasMap: useTaste ? tasteBias(taste, print) : {},
      casting,
      audioFp,
      excludeIds: avoid ? [avoid] : [],
    });
    const { ranked, guardRelaxed, songAxes, decisive } = rankRes;
    job.ranked = ranked;
    job.guardRelaxed = guardRelaxed;

    const examples = useTaste ? similarExamples(taste, print, key) : [];
    job.tasteUsed = examples.length;

    const topCandidates = pickTopCandidates(ranked, recentList, 4).map((item) => ({
      ...item,
      modeInfo: liveMap.get(item.id) ?? null,
    }));
    if (topCandidates.length === 0) throw new Error('当前没有可用的歌词动画模式');

    const validCandidateIds = new Set(ranked.map((item) => item.id));
    let decision;

    if (values.economy && decisive && !force && !avoid && !recalibrate) {
      const primary = topCandidates[0];
      const alt = topCandidates.find((c) => c.id !== primary.id) ?? null;
      decision = {
        mode: primary.id,
        params: {},
        fx: {},
        intensity: clampIntensityByAxes(songAxes.pace === 'dynamic' ? 'chaotic' : (songAxes.pace === 'static' ? 'calm' : 'normal'), songAxes),
        altMode: alt?.id ?? null,
        altParams: {},
        reason: '本地匹配度遥遥领先，直接选定',
        confidence: brief.confidence,
      };
    } else {
      setPhase(job, 'deciding', recalibrate ? '正在按实测听感校准舞台' : '正在挑选舞台与参数（第 2 步）');
      const effects = beatFxOn()
        ? Object.fromEntries(
          topCandidates
            .map((item) => [item.id, host.listBeatEffects(item.id)])
            .filter(([, list]) => list.length > 0),
        )
        : {};
      const topIdSet = new Set(topCandidates.map((c) => c.id));
      const others = ranked
        .filter((item) => !topIdSet.has(item.id))
        .map((item) => ({ id: item.id, label: nameOf(item.id) }));

      const messages = buildDecideMessages(brief, topCandidates, others, {
        title: song?.title ?? '',
        artist: song?.artist ?? '',
        previous: force || recalibrate ? null : (entry?.d ?? null),
        recentModes: recentList.filter((id) => liveMap.has(id)),
        userHint: values.userHint,
        effects,
        taste: useTaste ? { summary: summaryText(), examples: examples.map((item) => describeItem(item, nameOf)) } : null,
        avoid: avoid ? `${avoid}（${nameOf(avoid)}）` : null,
        audioSummary,
        guardRelaxed,
      });
      const { json } = await callModelMessages(job, messages, signal);
      const parsed = parseDecision(json, validCandidateIds);
      if (!parsed.mode) log?.warn?.(`AI 返回了不可用或被屏蔽的模式「${json?.mode}」，回退至硬护栏第一名`);

      const mode = parsed.mode ?? topCandidates[0].id;
      const modeInfo = liveMap.get(mode);
      const fallbackAlt = topCandidates.find((c) => c.id !== mode)?.id ?? ranked.find((r) => r.id !== mode)?.id ?? null;
      const altMode = parsed.altMode && parsed.altMode !== mode ? parsed.altMode : fallbackAlt;
      const altInfo = altMode ? liveMap.get(altMode) : null;

      let reason = parsed.reason;
      if (guardRelaxed !== 'none' && reason && !reason.includes('放宽')) {
        reason = `${reason}（可用模式较少，已放宽筛选）`.slice(0, 60);
      }

      decision = {
        mode,
        params: sanitizeParams(mode, parsed.params, modeInfo?.tuning ?? {}),
        fx: beatFxOn() ? sanitizeEffects(mode, parsed.beatEffects, host.listBeatEffects(mode)) : {},
        intensity: clampIntensityByAxes(parsed.animationIntensity, songAxes),
        ...(altMode ? { altMode } : {}),
        ...(altMode ? { altParams: sanitizeParams(altMode, parsed.altParams, altInfo?.tuning ?? {}) } : {}),
        reason,
        confidence: parsed.confidence,
      };
    }

    job.decision = decision;
    if (persist && values.remember && !job.instrumental) {
      await store.saveDecision(key, decision);
      if (entry?.recal) await store.setRecalibrate(key, false);
      // [P1-4] If audio fingerprint landed during a slow >45s LLM call, re-check contradiction right after saving!
      if (!job.usedRealAudio) {
        const latestEntry = await store.getSong(key);
        if (latestEntry?.a && shouldFlagRecalibrate(brief, decision, latestEntry.a)) {
          await store.setRecalibrate(key, true);
        }
      }
    } else if (job.instrumental && typeof store.deleteSong === 'function') {
      // [P1-6] Clean up any audio-only entry written before discovering the song had no lyrics.
      const latestEntry = await store.getSong(key);
      if (latestEntry && !latestEntry.b && !latestEntry.d && !latestEntry.u) {
        await store.deleteSong(key);
      }
    }
    return decision;
  };

  // ------------------------------------------------------------ remembered-song routing (full guardrail check)

  /** Minimalist 3-state remembered-song playback router (`locked` / `remembered` / `anti-repeat`). */
  const routeRememberedSong = (entry, liveModes, priorRecent = recentModes) => {
    const liveMap = new Map(liveModes.map((m) => [m.id, m]));
    const casting = catalog.getCasting();
    const castingPrefs = casting.prefs ?? {};
    const isUsable = (id, ignoreBan = false) => Boolean(id && liveMap.has(id) && (ignoreBan || castingPrefs[id]?.status !== 'ban'));

    const locked = Boolean(entry.locked);
    const base = entry.u
      ? {
        mode: entry.u.mode,
        params: entry.u.params ?? {},
        fx: entry.u.fx ?? {},
        intensity: entry.u.intensity ?? entry.d?.intensity ?? 'normal',
        altMode: entry.d?.altMode ?? (entry.d?.mode && entry.d.mode !== entry.u.mode ? entry.d.mode : null),
        altParams: entry.d?.altMode ? (entry.d?.altParams ?? {}) : (entry.d?.mode !== entry.u.mode ? (entry.d?.params ?? {}) : {}),
        reason: '你之前选定的模式',
        confidence: 1,
      }
      : entry.d;

    if (!base?.mode || !isUsable(base.mode, locked)) return null;

    // State 1: Locked -> always play preferred mode, even if colliding
    if (locked) {
      return { plan: base, phase: 'locked', decidedBy: 'locked', swapped: false };
    }

    const lastPlayed = priorRecent?.[0] ?? null;
    // State 2: Unlocked and no collision with previous song
    if (!lastPlayed || base.mode !== lastPlayed) {
      return {
        plan: base,
        phase: 'remembered',
        decidedBy: entry.u ? 'user-memory' : 'memory',
        swapped: false,
      };
    }

    // State 3: Unlocked and colliding with previous song -> 0-cost slide with full hard-guardrail validation ([P1-3])!
    let rankedList = null;
    let guardedIds = null;
    if (entry.b) {
      const bias = settings().learnTaste && taste.items.length > 0 ? tasteBias(taste, briefPrint(entry.b)) : {};
      rankedList = rankModes(entry.b, liveModes, {
        profileOf: catalog.profileOf,
        isModMode: catalog.isModMode,
        recentModes: priorRecent,
        tasteBiasMap: bias,
        casting,
        audioFp: entry.a ?? null,
      }).ranked;
      guardedIds = new Set(rankedList.map((r) => r.id));
    }

    const altAllowedByGuard = !guardedIds || guardedIds.has(base.altMode);
    if (base.altMode && base.altMode !== lastPlayed && base.altMode !== 'still' && isUsable(base.altMode, false) && altAllowedByGuard) {
      const altInfo = liveMap.get(base.altMode);
      return {
        plan: {
          mode: base.altMode,
          params: sanitizeParams(base.altMode, base.altParams ?? {}, altInfo?.tuning ?? {}),
          fx: {},
          intensity: base.intensity,
          reason: `防撞车，临时换了个同风格（原首选：${nameOf(base.mode)}）`,
          confidence: base.confidence ?? 0.85,
        },
        phase: 'anti-repeat',
        decidedBy: 'anti-repeat',
        swapped: true,
        primaryMode: base.mode,
      };
    }

    let localCandidate = null;
    if (rankedList) {
      localCandidate = rankedList.find((r) => r.id !== lastPlayed && r.id !== 'still' && isUsable(r.id, false))
        ?? rankedList.find((r) => r.id !== lastPlayed && isUsable(r.id, false));
    } else {
      // [P1-3] Brief-less legacy import fallback: exclude `still` and prefer conservative medium/neutral modes!
      const usablePool = liveModes.filter((m) => m.id !== 'still' && m.id !== lastPlayed && isUsable(m.id, false));
      localCandidate = usablePool.find((m) => {
        const p = catalog.profileOf(m);
        return p.pace === 'medium' && p.valence === 'neutral';
      }) ?? usablePool.find((m) => catalog.profileOf(m).pace === 'medium') ?? usablePool[0] ?? null;
    }

    if (localCandidate) {
      return {
        plan: {
          mode: localCandidate.id,
          params: {},
          resetFromSnapshot: true,
          fx: {},
          intensity: base.intensity,
          reason: `防撞车，临时换了个同风格（原首选：${nameOf(base.mode)}）`,
          confidence: base.confidence ?? 0.8,
        },
        phase: 'anti-repeat',
        decidedBy: 'anti-repeat',
        swapped: true,
        primaryMode: base.mode,
      };
    }

    return { plan: base, phase: 'remembered', decidedBy: 'memory', swapped: false };
  };

  // ------------------------------------------------------------ next-song prefetch

  const nextSong = () => {
    const playback = folium.playback;
    if (typeof playback?.getQueue !== 'function') return null;
    const queue = playback.getQueue({ limit: 1 });
    if (!queue || queue.kind === 'stage' || queue.currentIndex < 0 || queue.length === 0) return null;
    const loop = playback.getLoopMode?.() ?? 'off';
    if (loop === 'one') return null;
    let index = queue.currentIndex + 1;
    if (index >= queue.length) {
      if (loop !== 'all') return null;
      index = 0;
    }
    return playback.getQueue({ offset: index, limit: 1 })?.items?.find((item) => item.index === index)?.song ?? null;
  };

  const prepareNext = (delayMs = 1500) => {
    clearTimeout(prepareTimer);
    prepareTimer = setTimeout(() => { prepare().catch(() => {}); }, delayMs);
  };

  const prepare = async () => {
    if (disposed) return;
    const values = settings();
    if (!values.prefetch || !values.autoDecide || !values.remember) {
      next = null;
      emit();
      return;
    }
    if (!current || busy) return;
    const authPreflight = await credentials.inspectEndpoint(baseUrlFor(values));
    if (!authPreflight.readyForAuto || !values.model) {
      next = null;
      emit();
      return;
    }
    const song = nextSong();
    const key = songKeyOf(song);
    if (!song || key === current.key) {
      next = null;
      emit();
      return;
    }

    // [P1-5] Deduplicated recent list for prefetch, honoring `current.userMode`
    const activeCurMode = current.userMode ?? current.decision?.mode ?? host.getMode();
    const basePrior = Array.isArray(current.priorRecent) ? current.priorRecent : recentModes;
    const prefetchRecent = [activeCurMode, ...basePrior.filter((id) => id !== activeCurMode)].filter(Boolean).slice(0, 4);

    if (next?.key === key) {
      if (next.promise || next.phase === 'remembered') return;
      if (next.phase === 'ready') {
        if (next.decision?.mode && next.decision.mode === activeCurMode) {
          const savedNext = (await store.getSong(key)) ?? { b: next.brief, d: next.decision };
          const rerouted = routeRememberedSong(savedNext, syncCatalogModes(), prefetchRecent);
          if (rerouted) {
            next.decision = rerouted.plan;
            emit();
          }
        }
        return;
      }
    }

    prepareAbort?.abort();
    const controller = new AbortController();
    prepareAbort = controller;

    const job = {
      song,
      key,
      phase: 'idle',
      message: '',
      usage: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
      promise: null,
      freshlyPrepared: false,
    };
    next = job;
    const entry = (await store.getSong(key)) ?? {};
    if ((entry.d || entry.u) && !entry.recal) {
      const routed = routeRememberedSong(entry, syncCatalogModes(), prefetchRecent);
      job.decision = routed?.plan ?? (entry.u ? { mode: entry.u.mode, params: entry.u.params ?? {}, fx: entry.u.fx ?? {}, reason: '你之前选定的模式' } : entry.d);
      setPhase(job, 'remembered', '已记住，切歌时自动防撞套用');
      return;
    }

    job.freshlyPrepared = !entry.d && !entry.u;
    job.promise = (async () => {
      let lines = [];
      if (!entry.b) {
        setPhase(job, 'fetching', '正在获取下一首歌词');
        let lyrics;
        try {
          lyrics = await folium.omni.getLyrics(song);
        } catch (error) {
          setPhase(job, 'skipped', error?.code === 'unsupported' ? '本地歌曲播放时再决定' : '暂未拿到歌词，播放时再决定');
          return;
        }
        if (controller.signal.aborted) return;
        if (lyrics.isPureMusic || lyrics.lines.length === 0) {
          setPhase(job, 'skipped', '纯音乐或无歌词，播放时再决定');
          return;
        }
        lines = lyrics.lines;
      }
      await think(job, {
        song,
        key,
        lines,
        durationSeconds: lines[lines.length - 1]?.endTime ?? 0,
        theme: null,
        entry,
        recalibrate: Boolean(entry.recal),
        recent: prefetchRecent,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setPhase(job, 'ready', '已提前准备好，切过去直接套用');
      }
    })()
      .catch((error) => {
        if (error?.name === 'AbortError' || error?.aborted || controller.signal.aborted) return;
        log?.warn?.('提前准备下一首失败', { message: String(error?.message ?? error) });
        setPhase(job, 'error', String(error?.message ?? error));
      })
      .finally(() => {
        job.promise = null;
        emit();
      });
    await job.promise;
  };

  const runDecision = (gen, options = {}) => {
    abortCurrentDecision();
    const controller = new AbortController();
    decideAbort = controller;
    const target = current;

    const thinkingTask = (async () => {
      // Fail-fast on unconfigured / unconfirmed / insecure endpoint BEFORE waiting for lyrics or calling omni!
      await endpoint();
      const { song, key } = target;
      const entry = (await store.getSong(key)) ?? {};
      let lines = [];
      if (!entry.b || options.rebrief) {
        lines = await lyricsFor(song, key, gen, controller.signal);
        if (lines === null) return null;
      } else {
        lines = lastLyrics.key === key ? lastLyrics.lines : folium.lyrics.getLines();
      }
      target.lines = lines;
      return think(target, {
        song,
        key,
        lines,
        durationSeconds: folium.playback.getState().duration,
        theme: lastTheme.at >= target.startedAt ? lastTheme.theme : null,
        entry,
        recent: target.priorRecent ?? recentModes,
        ...options,
        signal: controller.signal,
      });
    })();

    // `busy` ONLY covers the LLM thinking stage — released before `applyWhenSafe`!
    const tracked = thinkingTask.finally(() => {
      if (busy === tracked) busy = null;
    });
    busy = tracked;

    return tracked
      .then(async (decision) => {
        if (!decision || gen !== generation || disposed) return;
        target.decidedBy = options.recalibrate ? 'recalibrated' : 'ai';
        prepareNext();
        const applied = await applyWhenSafe(gen, target, decision, 'applied');
        if (applied && gen === generation && !target.userOverrodeMode) {
          safeToast(`舞台总控：${nameOf(decision.mode)}${decision.reason ? `——${decision.reason}` : ''}`);
        }
      })
      .catch((error) => {
        if (error?.name === 'AbortError' || error?.aborted || gen !== generation) return;
        log?.warn?.('决策失败', { message: String(error?.message ?? error) });
        setPhase(target, SETUP_PAUSE_PHASES.includes(error?.code) ? error.code : 'error', String(error?.message ?? error));
      });
  };

  // ------------------------------------------------------------ event handlers

  const onSong = async (song) => {
    const nextKey = songKeyOf(song);
    const nextTa = songTitleArtistOf(song);
    // [Defense A] Idempotent early return on duplicate `playback.songChanged` for the currently playing track
    // (e.g. Folia 0.8.4 async coverUrl / album / stream metadata enrichment, or `t:*` -> `source:id` upgrade),
    // while still allowing intentional replay when `pendingRecal` is set or host mode diverged externally.
    if (song && current && isSameTrackIdentity({ key: current.key, ta: current.ta }, { key: nextKey, ta: nextTa })) {
      const inFlight = Boolean(busy) || ['waiting-lyrics', 'briefing', 'deciding', 'waiting-gap', 'waiting-prepare', 'tuning'].includes(current.phase);
      const targetMode = current.userMode ?? current.decision?.mode ?? null;
      const alreadyShowingTarget = Boolean(targetMode && host.getMode() === targetMode);
      if (!current.pendingRecal && (inFlight || alreadyShowingTarget)) {
        current.song = song;
        if (nextTa) current.ta = nextTa;
        if (String(current.key).startsWith('t:') && nextKey && !nextKey.startsWith('t:')) {
          current.key = nextKey;
          probe.onSongChange(song);
        }
        emit();
        return;
      }
    }

    if (settleTimer) settleSwitch(current).catch(() => {});
    abortCurrentDecision();
    manualTuneAbort?.abort();
    prepareAbort?.abort();
    prepareAbort = null;
    manualTuneEpoch += 1;
    pendingIntensity = null;
    generation += 1;
    applyToken += 1;
    const gen = generation;

    probe.onSongChange(song);
    const key = nextKey;
    current = song ? {
      song,
      key,
      ta: nextTa,
      startedAt: performance.now(),
      phase: 'idle',
      message: '',
      locked: false,
      usage: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
      userOverrodeMode: false,
      userOverrodeIntensity: false,
      audioFp: null,
      usedRealAudio: false,
      pendingRecal: false,
      antiRepeatSwapped: false,
      priorRecent: [],
    } : null;

    if (!current) {
      emit();
      return;
    }
    if (!host.available()) {
      setPhase(current, 'error', '需要 Folia 0.8.0+（Folium 2 / 1.8+）的公开歌词舞台接口');
      return;
    }

    recentModes = await store.getRecentModes();
    if (typeof store.getLastRecentSong === 'function') {
      lastRecentSong = await store.getLastRecentSong();
    }
    // [Defense B] Mathematical invariant: a song NEVER collides with itself (across duplicate events, single-track
    // loop, mod reload, or Folia restart). If `recentModes[0]` belongs to this very track, exclude slot 0 from `priorRecent`.
    const selfOwnsLatest = Boolean(
      recentModes.length > 0
      && lastRecentSong
      && isSameTrackIdentity(lastRecentSong, { key, ta: nextTa }),
    );
    current.priorRecent = selfOwnsLatest ? recentModes.slice(1) : [...recentModes];

    if (next?.key === key && next.promise) {
      setPhase(current, 'waiting-prepare', '这首歌正在提前准备中，马上好');
      await next.promise;
      if (gen !== generation) return;
    }

    const wasPrepared = Boolean(next?.key === key && next.phase === 'ready');
    const wasFreshlyPrepared = Boolean(wasPrepared && next?.freshlyPrepared);

    const entry = await store.getSong(key);
    if (gen !== generation) return;

    current.brief = entry?.b ?? null;
    current.audioFp = entry?.a ?? null;
    current.locked = Boolean(entry?.locked);
    current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);

    if (entry?.recal && entry?.b && settings().autoDecide) {
      setPhase(current, 'deciding', '上次听完发现节奏反差，正在自动校准舞台');
      await runDecision(gen, { recalibrate: true });
      return;
    }

    if ((entry?.u || entry?.d) && settings().remember) {
      const liveModes = syncCatalogModes();
      const routed = routeRememberedSong(entry, liveModes, current.priorRecent);
      if (routed) {
        // [Defense C] Freshly-prefetched unheard songs show `'applied'` on first play rather than `'remembered'`.
        const donePhase = (wasFreshlyPrepared && !routed.swapped && routed.phase !== 'locked')
          ? 'applied'
          : routed.phase;
        current.decision = routed.plan;
        current.decidedBy = donePhase === 'applied' ? 'ai' : routed.decidedBy;
        current.antiRepeatSwapped = routed.swapped;
        current.primaryMode = routed.primaryMode ?? routed.plan.mode;
        current.prepared = wasPrepared;
        prepareNext();
        const applied = await applyWhenSafe(gen, current, routed.plan, donePhase);
        if (applied && donePhase === 'applied' && gen === generation && !current.userOverrodeMode) {
          safeToast(`舞台总控：${nameOf(routed.plan.mode)}${routed.plan.reason ? `——${routed.plan.reason}` : ''}`);
        }
        return;
      }
    }

    if (!settings().autoDecide) {
      setPhase(current, 'idle', '自动决策已关闭');
      return;
    }
    setPhase(current, 'waiting-lyrics', '等歌词加载');
    await runDecision(gen, {});
  };

  const onModeChanged = (mode, origin) => {
    if (!current || host.isOwnWrite(origin)) return;
    if (origin?.kind === 'mod') {
      current.userOverrodeMode = true;
      applyToken += 1;
      setPhase(current, 'user', `模组 ${origin.modId} 切换到了 ${nameOf(mode)}，本首不再自动切模式`);
      return;
    }
    if (performance.now() - current.startedAt < userChangeGraceMs) return;
    current.userOverrodeMode = true;
    current.userMode = mode;
    applyToken += 1;
    recordSongRecentMode(current, mode).catch(() => {});
    if (settings().remember) store.saveUserChoice(current.key, mode).catch(() => {});
    setPhase(current, 'user', `你手动换成了 ${nameOf(mode)}`);
    prepareNext();
    const target = current;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { settleSwitch(target).catch(() => {}); }, settleMs);
  };

  const onAnimationIntensityChanged = (_intensity, origin) => {
    if (!current || host.isOwnWrite(origin)) return;
    // [P1-1] Folia emits `origin.kind === 'user'` on host-driven per-song theme switches right after a song change!
    // Only another mod (`origin.kind === 'mod'`) bypasses the grace window.
    if (origin?.kind === 'mod') {
      current.userOverrodeIntensity = true;
      emit();
      return;
    }
    if (performance.now() - current.startedAt < userChangeGraceMs) return;
    current.userOverrodeIntensity = true;
    emit();
  };

  const onThemeChanged = (theme) => {
    lastTheme = { theme, at: performance.now() };
    const wasReady = themeReady;
    themeReady = true;
    // [P1-2] First real theme arrived: capture user's true original intensity into lazy snapshot, then apply deferred intensity!
    if (!wasReady && pendingIntensity && current?.key === pendingIntensity.key && !current.userOverrodeIntensity && settings().adjustIntensity !== false) {
      const deferred = pendingIntensity;
      pendingIntensity = null;
      const realInitial = VALID_INTENSITIES.includes(theme?.animationIntensity)
        ? theme.animationIntensity
        : host.getAnimationIntensity();
      (async () => {
        await host.ensureLazySnapshot(store, { intensity: true, initialIntensity: realInitial });
        if (current?.key === deferred.key && !current.userOverrodeIntensity) {
          host.setAnimationIntensity(deferred.value);
          emit();
        }
      })().catch(() => {});
    }
  };

  const importPastChoices = async () => {
    for (const key of (await store.keys()).slice().reverse()) {
      const entry = await store.getSong(key);
      if (!entry?.u?.mode || !entry.b) continue;
      const from = entry.d?.mode && entry.d.mode !== entry.u.mode ? entry.d.mode : null;
      taste = addFeedback(taste, { k: key, t: '', ...briefPrint(entry.b), kind: 'switch', from, to: entry.u.mode, at: entry.u.at });
    }
    await store.saveTaste(taste).catch(() => {});
  };

  // ------------------------------------------------------------ user actions

  const decideNow = async ({ force = false, rebrief = false, avoid = null } = {}) => {
    if (!current) return '现在没有在播放的歌';
    if (busy) return '正在思考中，请稍候';
    if (force && !rebrief && !avoid && aiPickOf(current)) {
      await remember(current, 'redo', { from: aiPickOf(current) });
    }
    if (force) {
      await store.forgetDecision(current.key);
      current.locked = false;
      current.userOverrodeMode = false;
      current.userOverrodeIntensity = false;
      current.userMode = null;
    } else {
      const entry = await store.getSong(current.key);
      if (entry?.d || entry?.u) {
        current.brief = entry.b ?? current.brief;
        current.audioFp = entry.a ?? current.audioFp;
        current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);
        // [P1-5] Route against `current.priorRecent` so clicking `decideNow` never self-collides!
        const routed = routeRememberedSong(entry, syncCatalogModes(), current.priorRecent);
        if (routed) {
          current.decision = routed.plan;
          current.decidedBy = routed.decidedBy;
          current.antiRepeatSwapped = routed.swapped;
          current.primaryMode = routed.primaryMode ?? routed.plan.mode;
          await applyWhenSafe(generation, current, routed.plan, routed.phase);
          return '已套用记住的选择';
        }
      }
    }
    await runDecision(generation, { force, rebrief, avoid });
    return current.phase === 'applied' ? '已完成' : (current.message || current.phase);
  };

  const chooseMode = async (mode) => {
    if (!current) return '现在没有在播放的歌';
    const modeInfo = host.infoOf(mode);
    if (!modeInfo) return `当前没有这个模式：${mode}`;

    const target = current;
    const from = aiPickOf(target);
    const prevMode = host.getMode();

    applyToken += 1;
    abortCurrentDecision();
    manualTuneAbort?.abort();
    manualTuneEpoch += 1;
    const myEpoch = manualTuneEpoch;
    const controller = new AbortController();
    manualTuneAbort = controller;

    host.setMode(mode);
    clearTimeout(settleTimer);
    settleTimer = null;
    target.userOverrodeMode = true;
    target.userMode = mode;
    target.tasteRecorded = mode;
    target.antiRepeatSwapped = false;
    setPhase(target, 'user', `你换成了 ${nameOf(mode)}`);

    await recordSongRecentMode(target, mode);
    if (settings().remember) await store.saveUserChoice(target.key, mode).catch(() => {});
    if (from && from !== mode) await remember(target, 'switch', { from, to: mode });
    prepareNext();

    const tuned = await tuneManual(target, mode, myEpoch, controller.signal, prevMode);
    if (myEpoch !== manualTuneEpoch) return `已换成 ${nameOf(mode)}`;
    const notes = [];
    if (tuned) notes.push('已按这首歌调好参数');
    if (from && from !== mode && settings().learnTaste) notes.push('已记入口味');
    return `已换成 ${nameOf(mode)}${notes.length ? `，${notes.join('，')}` : ''}`;
  };

  const toggleLockCurrent = async () => {
    if (!current?.key) return '现在没有在播放的歌';
    const nextLocked = !current.locked;
    const entry = await store.getSong(current.key);
    if (nextLocked) {
      // [P2-2] What-You-See-Is-What-You-Lock: when locking during an anti-repeat temporary swap,
      // promote the mode currently displayed on screen to the song's preferred choice!
      if (current.antiRepeatSwapped && current.decision?.mode) {
        await store.saveUserChoice(current.key, current.decision.mode, {
          params: current.decision.params,
          fx: current.decision.fx,
          intensity: current.decision.intensity,
        });
        current.antiRepeatSwapped = false;
        current.primaryMode = current.decision.mode;
      } else if (!entry?.u && !entry?.d) {
        const curMode = current.userMode ?? current.decision?.mode ?? host.getMode();
        if (curMode) await store.saveUserChoice(current.key, curMode);
      }
    }
    await store.setLocked(current.key, nextLocked);
    current.locked = nextLocked;
    if (nextLocked) {
      current.phase = 'locked';
      current.message = '已锁定，连播也不会临时换走';
    } else if (current.phase === 'locked') {
      current.phase = 'remembered';
      current.message = '已取消锁定，恢复防撞车保护';
    }
    emit();
    return nextLocked ? '已锁定这首歌的模式' : '已取消锁定（仍保留首选记忆）';
  };

  const feedback = async (verdict) => {
    if (!current?.decision && !current?.userMode) return '这首歌还没有选定模式';
    if (busy) return '正在思考中，请稍候';
    const mode = current.userMode ?? current.decision?.mode;
    if (verdict === 'up') {
      current.liked = mode;
      return (await remember(current, 'up', { to: mode }))
        ? `已记下：${nameOf(mode)} 适合这类歌`
        : '没有记下（口味学习已关闭，或这首歌还没有简报）';
    }
    await remember(current, 'down', { from: mode });
    await store.forgetDecision(current.key);
    current.locked = false;
    current.userOverrodeMode = false;
    current.userMode = null;
    await runDecision(generation, { force: true, avoid: mode });
    return current.phase === 'applied' ? `已换成 ${nameOf(current.decision.mode)}` : (current.message || current.phase);
  };

  const setCastingPref = async (modeId, patch) => {
    const cur = await store.getCasting();
    const prev = cur.prefs[modeId] ?? {};
    const nextPref = { ...prev, ...patch };
    if (nextPref.status === 'normal') delete nextPref.status;
    if (typeof nextPref.note === 'string') {
      nextPref.note = nextPref.note.trim().slice(0, 80);
      if (!nextPref.note) delete nextPref.note;
    }
    if (!nextPref.pace) delete nextPref.pace;
    if (!nextPref.valence) delete nextPref.valence;

    const nextPrefs = { ...cur.prefs };
    if (Object.keys(nextPref).length === 0) delete nextPrefs[modeId];
    else nextPrefs[modeId] = nextPref;

    const saved = await store.saveCasting({ ...cur, prefs: nextPrefs });
    catalog.setCasting(saved);
    if (current?.brief) current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);
    emit();
    return '已更新选角偏好';
  };

  const setCastingStrategy = async (strategy) => {
    const cur = await store.getCasting();
    const saved = await store.saveCasting({ ...cur, strategy });
    catalog.setCasting(saved);
    if (current?.brief) current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);
    emit();
    return '已切换选角倾向';
  };

  const importLegacyData = async () => {
    const picked = await pickAndReadLegacyFile(folium);
    if (!picked.ok) {
      return picked.reason === 'cancelled' ? '已取消导入' : `无法读取文件（${picked.reason}）`;
    }
    const parsed = parseLegacyData(picked.raw);
    if (!parsed) return '文件格式不对或已损坏，未导入任何数据';
    const liveIds = new Set(syncCatalogModes().map((m) => m.id));
    const res = await mergeLegacyIntoStore(store, parsed, liveIds);
    taste = normalizeTaste(await store.getTaste());
    await catalog.init();
    recentModes = await store.getRecentModes();
    if (current?.brief) current.ranked = rankForPanel(current.brief, current.audioFp, current.priorRecent);
    emit();
    return `导入完成：补入 ${res.addedSongs} 首歌记忆`
      + (res.mergedTaste ? `、${res.mergedTaste} 条口味` : '')
      + (res.mergedProfiles ? `、${res.mergedProfiles} 个模组画像` : '')
      + (res.skippedDead ? `（自动忽略 ${res.skippedDead} 首已卸载模式）` : '');
  };

  const restoreSnapshot = async () => {
    const saved = await store.getSnapshot();
    if (!saved) return '还没有改动过你的设置';
    applyToken += 1;
    pendingIntensity = null;
    const ok = await host.restore(saved);
    if (ok) await store.clearSnapshot();
    if (current) {
      current.userOverrodeMode = true;
      current.userOverrodeIntensity = true;
    }
    emit();
    return ok ? '已恢复原来的模式、参数与动效强度' : '部分设置因宿主限流暂未恢复，请稍后再点一次恢复';
  };

  const getAudioBadgeState = () => {
    if (!current) return 'lyrics-only';
    if (current.audioFp || current.usedRealAudio) return 'calibrated';
    const live = probe.getLiveStatus(current.key);
    if (settings().audioProbe !== false && live.collecting) return 'listening';
    return 'lyrics-only';
  };

  const stop = () => {
    disposed = true;
    generation += 1;
    applyToken += 1;
    manualTuneEpoch += 1;
    pendingIntensity = null;
    abortCurrentDecision();
    abortDescribeMods();
    manualTuneAbort?.abort();
    prepareAbort?.abort();
    clearTimeout(prepareTimer);
    clearTimeout(settleTimer);
  };

  const refreshAuthAndReact = async () => {
    if (disposed) return null;
    const rawBaseUrl = baseUrlFor(settings());
    const info = await credentials.inspectEndpoint(rawBaseUrl);
    const nextEpKey = info.endpointKey ?? `invalid:${rawBaseUrl}`;

    if (lastObservedEndpointKey !== null && nextEpKey !== lastObservedEndpointKey) {
      abortCurrentDecision();
      abortDescribeMods();
      prepareAbort?.abort();
      prepareAbort = null;
      manualTuneAbort?.abort();
      manualTuneEpoch += 1;
      clearTimeout(prepareTimer);
      next = null;
    }
    lastObservedEndpointKey = nextEpKey;

    if (!info.readyForAuto) {
      abortCurrentDecision();
      abortDescribeMods();
      clearTimeout(prepareTimer);
      prepareAbort?.abort();
      prepareAbort = null;
      next = null;
      if (current && (!current.decision || SETUP_PAUSE_PHASES.includes(current.phase))) {
        setPhase(current, info.code, info.message);
      } else {
        emit();
      }
      return info;
    }

    maybeBackgroundDescribeMods();
    if (current && SETUP_PAUSE_PHASES.includes(current.phase) && !busy) {
      if (settings().autoDecide) {
        await runDecision(generation, {});
      } else {
        setPhase(current, 'idle', '接口与密钥已就绪');
      }
    } else {
      prepareNext();
      emit();
    }
    return info;
  };

  return {
    modeCatalog: catalog,
    audioProbe: probe,
    forEvaluation: () => ({ think, endpoint, emit, isDisposed: () => disposed }),
    onRender: (fn) => {
      renderListeners.add(fn);
      return () => renderListeners.delete(fn);
    },
    start: async () => {
      await credentials.init();
      const initialRawBase = baseUrlFor(settings());
      const initialInfo = await credentials.inspectEndpoint(initialRawBase);
      lastObservedEndpointKey = initialInfo.endpointKey ?? `invalid:${initialRawBase}`;
      totals = await store.getStats();
      recentModes = await store.getRecentModes();
      if (typeof store.getLastRecentSong === 'function') {
        lastRecentSong = await store.getLastRecentSong();
      }
      await catalog.init();
      syncCatalogModes();
      const storedTaste = await store.getTaste();
      taste = normalizeTaste(storedTaste);
      if (storedTaste === undefined || storedTaste === null) await importPastChoices().catch(() => {});
      const lines = folium.lyrics.getLines();
      const { song } = folium.playback.getState();
      if (song && lines.length > 0) lastLyrics = { key: songKeyOf(song), lines };
      if (initialInfo.readyForAuto) maybeBackgroundDescribeMods();
      await onSong(song);
    },
    stop,
    dispose: stop,
    onSongChanged: (song) => onSong(song).catch((error) => log?.warn?.('换歌处理出错', { message: String(error?.message ?? error) })),
    onLyricsLoaded: (song, lines) => { lastLyrics = { key: songKeyOf(song), lines: lines ?? [] }; },
    onThemeChanged,
    onModeChanged,
    onAnimationIntensityChanged,
    onQueueChanged: () => prepareNext(),
    onSetupChanged: () => refreshAuthAndReact().catch((error) => log?.warn?.('设置刷新出错', { message: String(error?.message ?? error) })),
    onSecretChanged: () => (async () => {
      const changed = await credentials.onExternalSecretChanged(baseUrlFor(settings()));
      if (changed) await refreshAuthAndReact();
    })().catch((error) => log?.warn?.('密钥刷新出错', { message: String(error?.message ?? error) })),
    saveEndpointApiKey: async (newKey) => {
      await credentials.saveKeyForEndpoint(baseUrlFor(settings()), newKey);
      await refreshAuthAndReact();
      return '密钥已加密保存并绑定到当前服务地址';
    },
    confirmLegacyKeyForCurrentEndpoint: async () => {
      await credentials.confirmLegacyKeyForEndpoint(baseUrlFor(settings()));
      await refreshAuthAndReact();
      return '已确认旧密钥归属当前服务地址，自动决策已恢复';
    },
    confirmKeylessLocalEndpoint: async () => {
      await credentials.confirmKeylessLocalEndpoint(baseUrlFor(settings()));
      await refreshAuthAndReact();
      return '已启用本机无密钥模式（不会携带任何旧密钥），自动决策已恢复';
    },
    clearUnboundKey: async () => {
      await credentials.clearUnboundKey(baseUrlFor(settings()));
      await refreshAuthAndReact();
      return '已清空待确认的旧密钥';
    },
    testConnection: async () => {
      let config;
      try {
        config = await endpoint({ allowEmptyModel: true, forManualTest: true });
      } catch (error) {
        const msg = String(error?.message ?? error);
        return {
          models: null,
          modelsError: msg,
          modelListed: null,
          chat: null,
          chatError: settings().model ? msg : null,
        };
      }
      const report = await testConnection(config);
      if (config.model && report.chat) await rememberCompat(config, report.chat.compat);
      return report;
    },
    decideNow,
    repickMode: () => decideNow({ force: true }),
    rebriefSong: () => decideNow({ force: true, rebrief: true }),
    chooseMode,
    toggleLockCurrent,
    feedback,
    restoreSnapshot,
    restore: restoreSnapshot,
    redescribeMods: (opts) => redescribeMods({ force: true, ...opts }),
    setCastingPref,
    setCastingStrategy,
    importLegacyData,
    getTaste: () => ({ items: taste.items, summary: summaryText() }),
    clearTaste: async () => {
      taste = emptyTaste();
      await store.saveTaste(taste);
      emit();
      return '已清除口味记录';
    },
    getState: () => {
      const liveModes = syncCatalogModes();
      const casting = catalog.getCasting();
      const modes = liveModes.map((m) => {
        const prof = catalog.profileOf(m);
        const pref = casting.prefs?.[m.id] ?? {};
        return {
          id: m.id,
          label: catalog.labelOf(m),
          kind: m.kind,
          source: prof.source,
          baseSource: prof.baseSource ?? prof.source,
          pace: prof.pace,
          valence: prof.valence,
          status: pref.status ?? 'normal',
          note: pref.note ?? '',
        };
      });
      return {
        current: current ? { ...current, audioBadge: getAudioBadgeState() } : null,
        next,
        totals,
        recentModes,
        busy: Boolean(busy),
        describingMods,
        beat: host.beatMode(),
        intensity: host.getAnimationIntensity(),
        intensitySupported: host.capabilities().animationIntensity,
        auth: credentials.getCachedStatus(),
        casting,
        modes,
      };
    },
  };
};
