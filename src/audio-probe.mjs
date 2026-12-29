// Dual-layer audio perception engine:
//   Layer 1 (`readHostAnalysis`) : Zero-permission read of cached `folium.analysis`
//                                  (Folium 2.5+) for exact BPM, beat impact & drums;
//                                  strictly distinguishes measured `accents` from
//                                  placeholder all-1 `beats.strengths`.
//   Layer 2 (`createAudioProbe`) : Invisible `stageLayers` audio analyser sampling
//                                  throttled to 10 Hz (every 100 ms), aggregated by
//                                  `songKey` across visualizer remounts, ignoring
//                                  dead/all-zero signals (`p < 0.02`), enforcing a
//                                  12 s minimum floor on short tracks, and notifying
//                                  the UI on first audible sample.

import { songKeyOf, songTitleArtistOf } from './song-context.mjs';

const SAMPLE_INTERVAL_MS = 100;
const MIN_READY_SECONDS = 45;
const MIN_SHORT_SONG_SECONDS = 12;
const MIN_SIGNAL_PEAK = 0.02;
const MAX_SAMPLES_PER_SONG = 6000; // 10 min @ 10 Hz
const MAX_CACHED_ACCUMULATORS = 4;

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const round2 = (v) => Math.round(clamp01(v) * 100) / 100;

const meanOf = (values) => {
  if (!Array.isArray(values) || values.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) sum += Number(values[i]) || 0;
  return sum / values.length;
};

const percentileOf = (values, q = 0.9) => {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * q)));
  return sorted[idx];
};

const paceWordOf = (ph) => {
  if (ph === 'd' || ph === 'dynamic') return '高能动感';
  if (ph === 's' || ph === 'static') return '静谧舒缓';
  return '中速均衡';
};

/** Formats an audio fingerprint or host analysis record into a single compact line for prompts. */
export const summarizeAudioFingerprint = (fp) => {
  if (!fp || typeof fp !== 'object') return '';
  const parts = [];
  if (Number(fp.bpm) > 0) parts.push(`BPM ${Math.round(fp.bpm)}`);
  parts.push(`实测音频能量均值 ${round2(fp.e)}（峰值 P90 ${round2(fp.p)}）`);
  parts.push(`低频鼓点驱动 ${round2(fp.b)}`);
  if (Number(fp.d) > 0) parts.push(`段落动态差 ${round2(fp.d)}`);
  parts.push(`听感律动定档：${paceWordOf(fp.ph ?? fp.paceHint)}`);
  return parts.join('，');
};

/**
 * Layer 1: Reads Folia's already-cached beat/drum analysis (`folium.analysis`)
 * without ever triggering GPU separation. Safe no-op (`null`) on older hosts.
 */
export const readHostAnalysis = async (folium, song) => {
  if (typeof folium?.analysis?.getBeats !== 'function') return null;
  try {
    const [beatsRes, drumsRes] = await Promise.allSettled([
      folium.analysis.getBeats(song),
      typeof folium.analysis.getDrums === 'function' ? folium.analysis.getDrums(song) : Promise.resolve(null),
    ]);
    const beats = beatsRes.status === 'fulfilled' ? beatsRes.value : null;
    const drums = drumsRes.status === 'fulfilled' ? drumsRes.value : null;
    const hasBeats = Array.isArray(beats?.times) && beats.times.length >= 2;
    const hasDrums = Array.isArray(drums?.times) && drums.times.length > 0;
    if (!hasBeats && !hasDrums) return null;

    let bpm = 0;
    let spanSeconds = 0;
    if (hasBeats) {
      const pulseFlags = beats.accents?.pulse;
      const pulseTimes = Array.isArray(pulseFlags) && pulseFlags.length === beats.times.length
        ? beats.times.filter((_, idx) => pulseFlags[idx])
        : beats.times;
      const baseTimes = pulseTimes.length >= 2 ? pulseTimes : beats.times;
      spanSeconds = Math.max(1, baseTimes[baseTimes.length - 1] - baseTimes[0]);
      const intervals = [];
      for (let i = 1; i < baseTimes.length; i += 1) {
        const dt = baseTimes[i] - baseTimes[i - 1];
        if (dt >= 0.2 && dt <= 2.0) intervals.push(dt);
      }
      if (intervals.length > 0) {
        const medianDt = percentileOf(intervals, 0.5);
        if (medianDt > 0) bpm = Math.round(60 / medianDt);
      }
    } else if (hasDrums && drums.times.length >= 2) {
      spanSeconds = Math.max(1, drums.times[drums.times.length - 1] - drums.times[0]);
    }

    // [P0-2] Folium contract fills `beats.strengths` with all `1`s when `accents` was not measured.
    // Never treat unmeasured placeholder `strengths` as high impact!
    const hasAccents = Array.isArray(beats?.accents?.impact) && beats.accents.impact.length > 0;
    const drumHitsPerSec = hasDrums && spanSeconds > 0 ? drums.times.length / spanSeconds : 0;

    let impact;
    let p90;
    if (hasAccents) {
      const trackScale = Number(beats.accents.trackScale ?? 1) || 1;
      impact = clamp01(meanOf(beats.accents.impact) * trackScale);
      p90 = clamp01(percentileOf(beats.accents.impact, 0.9) * trackScale);
    } else if (hasDrums && drums.times.length >= 8 && Array.isArray(drums.strengths) && drums.strengths.length > 0) {
      impact = clamp01(meanOf(drums.strengths));
      p90 = clamp01(percentileOf(drums.strengths, 0.9));
    } else {
      impact = 0.45;
      p90 = 0.5;
    }

    const lowShare = Array.isArray(beats?.accents?.low) && beats.accents.low.length > 0
      ? meanOf(beats.accents.low)
      : 0.45;
    const bassDrive = clamp01(lowShare * 0.6 + Math.min(1, drumHitsPerSec / 3) * meanOf(drums?.strengths ?? [0.5]) * 0.4);

    const rhythmicArr = beats?.accents?.rhythmic;
    const rhythmicRatio = Array.isArray(rhythmicArr) && rhythmicArr.length > 0
      ? rhythmicArr.filter(Boolean).length / rhythmicArr.length
      : clamp01(hasDrums ? Math.min(1, drumHitsPerSec / 2) : 0.5);

    let ph = 'm';
    if (hasAccents) {
      if ((bpm >= 122 && impact >= 0.52) || impact >= 0.68 || (drumHitsPerSec >= 1.8 && impact >= 0.5)) {
        ph = 'd';
      } else if ((bpm > 0 && bpm <= 82 && impact <= 0.35 && drumHitsPerSec <= 0.4) || (impact <= 0.25 && drumHitsPerSec <= 0.25)) {
        ph = 's';
      }
    } else if ((bpm >= 126 && drumHitsPerSec >= 1.5) || (drumHitsPerSec >= 2.2 && impact >= 0.55)) {
      ph = 'd';
    } else if (bpm > 0 && bpm <= 82 && (!hasDrums || drumHitsPerSec <= 0.35)) {
      ph = 's';
    }

    const paceHint = ph === 'd' ? 'dynamic' : (ph === 's' ? 'static' : 'medium');
    const out = {
      source: 'host-analysis',
      bpm,
      e: round2(impact),
      b: round2(bassDrive),
      d: round2(rhythmicRatio),
      p: round2(p90),
      ph,
      paceHint,
    };
    out.summary = summarizeAudioFingerprint(out);
    return out;
  } catch {
    return null;
  }
};

/** Detects strong lyrics-vs-audio pace contradiction ("丧词炸曲" or "燃词静曲"). */
export const detectContradiction = (briefOrPace, audioFp) => {
  const pace = typeof briefOrPace === 'string' ? briefOrPace : briefOrPace?.pace;
  const ph = audioFp?.ph ?? (audioFp?.paceHint === 'dynamic' ? 'd' : (audioFp?.paceHint === 'static' ? 's' : null));
  if (!pace || !ph) return false;
  if (pace === 'static' && ph === 'd') return true;
  if (pace === 'dynamic' && ph === 's') return true;
  return false;
};

export const createAudioProbe = ({ enabled = () => true, onFingerprintReady = null, onCollectingStart = null } = {}) => {
  const accumulators = new Map(); // songKey -> stats
  let activeKey = null;
  let activeTa = '';

  /**
   * Resolves the canonical `songKey` for `stageLayers` callbacks: Folia 0.8.4 Stage
   * snapshots may omit `song.id` (`id: null`, leaving only `title`/`artist`), so we
   * strictly preserve the active `source:id` key whenever `ctx.song` lacks `id` and
   * matches (or omits) the current track's `title|artist`.
   */
  const resolveProbeKey = (song) => {
    if (!song) return activeKey;
    const rawKey = songKeyOf(song);
    const songTa = songTitleArtistOf(song);
    if (!song.id && activeKey && !activeKey.startsWith('t:')) {
      if (!songTa || !activeTa || songTa === activeTa) return activeKey;
    }
    return rawKey ?? activeKey;
  };

  const ensureAccumulator = (key, duration = 0) => {
    if (!accumulators.has(key)) {
      if (accumulators.size >= MAX_CACHED_ACCUMULATORS) {
        const oldestKey = accumulators.keys().next().value;
        accumulators.delete(oldestKey);
      }
      accumulators.set(key, {
        key,
        lastSampleTs: null,
        samples: 0,
        audibleSamples: 0,
        notifiedCollecting: false,
        duration: Number(duration) || 0,
        powerSum: 0,
        bassSum: 0,
        powers: [],
        chorusSum: 0,
        chorusCount: 0,
        verseSum: 0,
        verseCount: 0,
        flushed: null,
      });
    }
    const acc = accumulators.get(key);
    if (Number(duration) > 0) acc.duration = Number(duration);
    return acc;
  };

  const isReady = (acc) => {
    if (!acc) return false;
    const sampledSeconds = acc.samples * (SAMPLE_INTERVAL_MS / 1000);
    const threshold = acc.duration > 0
      ? Math.max(MIN_SHORT_SONG_SECONDS, Math.min(MIN_READY_SECONDS, acc.duration * 0.5))
      : MIN_READY_SECONDS;
    return sampledSeconds >= threshold;
  };

  const buildFingerprint = (acc) => {
    if (!acc || acc.samples === 0) return null;
    const pRaw = percentileOf(acc.powers, 0.9);
    // [P1-4] Reject silent / unanalysed external Stage sources whose readings stay near 0.
    if (pRaw < MIN_SIGNAL_PEAK) return null;
    const e = round2(acc.powerSum / acc.samples);
    const b = round2(acc.bassSum / acc.samples);
    const p = round2(pRaw);
    const dynRaw = acc.chorusCount >= 5 && acc.verseCount >= 5
      ? Math.max(0, acc.chorusSum / acc.chorusCount - acc.verseSum / acc.verseCount)
      : Math.max(0, p - e);
    const d = round2(dynRaw);

    let ph = 'm';
    if ((e >= 0.52 && p >= 0.68) || (b >= 0.55 && p >= 0.62) || e >= 0.62) {
      ph = 'd';
    } else if (e <= 0.26 && p <= 0.42 && b <= 0.28) {
      ph = 's';
    }
    return { e, b, d, p, ph };
  };

  const flushIfReady = (songKey = activeKey) => {
    if (!songKey) return null;
    const acc = accumulators.get(songKey);
    if (!acc) return null;
    if (acc.flushed) return acc.flushed;
    if (!isReady(acc)) return null;
    const fp = buildFingerprint(acc);
    if (!fp) return null;
    acc.flushed = fp;
    onFingerprintReady?.(songKey, fp);
    return fp;
  };

  const onSongChange = (song) => {
    if (!song) {
      if (activeKey) flushIfReady(activeKey);
      activeKey = null;
      activeTa = '';
      return;
    }
    const nextKey = songKeyOf(song);
    const nextTa = songTitleArtistOf(song);

    // If `stageLayers.mount` fired a few ms earlier with `id: null` (`t:*`) for this exact track,
    // migrate its accumulator seamlessly into the resolved `source:id` key without flushing an orphan `t:*` entry!
    if (nextKey && !nextKey.startsWith('t:') && activeKey && activeKey.startsWith('t:') && nextTa && activeTa === nextTa) {
      const tempAcc = accumulators.get(activeKey);
      accumulators.delete(activeKey);
      if (tempAcc && !accumulators.has(nextKey)) {
        tempAcc.key = nextKey;
        accumulators.set(nextKey, tempAcc);
      }
      activeKey = nextKey;
      activeTa = nextTa;
      ensureAccumulator(nextKey);
      return;
    }

    // Conversely, if an `id: null` update arrives for the already-active `source:id` track, keep `activeKey`!
    if (!song.id && activeKey && !activeKey.startsWith('t:') && (!nextTa || !activeTa || nextTa === activeTa)) {
      if (nextTa) activeTa = nextTa;
      return;
    }

    if (activeKey && activeKey !== nextKey) {
      flushIfReady(activeKey);
    }
    activeKey = nextKey;
    activeTa = nextTa;
    if (nextKey) ensureAccumulator(nextKey);
  };

  const onFrame = (ctx, timestamp = undefined) => {
    if (!enabled() || !ctx || ctx.isPreview || ctx.staticMode) return false;
    if (typeof ctx.isPaused === 'function' && ctx.isPaused()) return false;
    const key = resolveProbeKey(ctx.song);
    if (!key) return false;
    if (key !== activeKey) {
      activeKey = key;
      const ta = songTitleArtistOf(ctx.song);
      if (ta) activeTa = ta;
    } else if (!activeTa && ctx.song) {
      activeTa = songTitleArtistOf(ctx.song);
    }

    const duration = typeof ctx.getDuration === 'function' ? ctx.getDuration() : 0;
    const acc = ensureAccumulator(key, duration);
    const ts = Number.isFinite(timestamp) ? timestamp : performance.now();
    if (acc.lastSampleTs !== null && ts >= acc.lastSampleTs && ts - acc.lastSampleTs < SAMPLE_INTERVAL_MS) {
      return false;
    }
    acc.lastSampleTs = ts;

    if (acc.samples >= MAX_SAMPLES_PER_SONG) {
      flushIfReady(key);
      return false;
    }

    const power = clamp01(ctx.audio?.getPower?.() ?? 0);
    const bands = ctx.audio?.getBands?.() ?? {};
    const bassDrive = clamp01((Number(bands.bass) || 0) * 0.7 + (Number(bands.lowMid) || 0) * 0.3);

    acc.samples += 1;
    acc.powerSum += power;
    acc.bassSum += bassDrive;
    acc.powers.push(power);

    if (power >= MIN_SIGNAL_PEAK || bassDrive >= MIN_SIGNAL_PEAK) {
      acc.audibleSamples += 1;
      if (!acc.notifiedCollecting) {
        acc.notifiedCollecting = true;
        onCollectingStart?.(key);
      }
    }

    const lineIdx = typeof ctx.getLineIndex === 'function' ? ctx.getLineIndex() : -1;
    if (lineIdx >= 0 && Array.isArray(ctx.lines) && ctx.lines[lineIdx]) {
      if (ctx.lines[lineIdx].isChorus) {
        acc.chorusSum += power;
        acc.chorusCount += 1;
      } else {
        acc.verseSum += power;
        acc.verseCount += 1;
      }
    }

    if (!acc.flushed && isReady(acc)) {
      flushIfReady(key);
    }
    return true;
  };

  /** Invisible Folium `stageLayers` mount: zero DOM nodes, zero pointer capture. */
  const mount = (container, ctx) => {
    if (container?.style) container.style.pointerEvents = 'none';
    const key = resolveProbeKey(ctx?.song);
    if (key) {
      if (key !== activeKey) {
        activeKey = key;
        const ta = songTitleArtistOf(ctx?.song);
        if (ta) activeTa = ta;
      } else if (!activeTa && ctx?.song) {
        activeTa = songTitleArtistOf(ctx.song);
      }
      const acc = ensureAccumulator(key, typeof ctx?.getDuration === 'function' ? ctx.getDuration() : 0);
      acc.lastSampleTs = null;
    }
    const stopFrame = ctx?.onFrame?.((ts) => onFrame(ctx, ts));
    return () => {
      if (typeof stopFrame === 'function') stopFrame();
    };
  };

  const getLiveStatus = (songKey = activeKey) => {
    const acc = songKey ? accumulators.get(songKey) : null;
    if (!acc) return { collecting: false, sampledSeconds: 0, ready: false, fingerprint: null };
    const sampledSeconds = Math.round(acc.samples * (SAMPLE_INTERVAL_MS / 1000) * 10) / 10;
    const fp = acc.flushed ?? (isReady(acc) ? buildFingerprint(acc) : null);
    return {
      collecting: enabled() && !acc.flushed && acc.audibleSamples > 0,
      sampledSeconds,
      ready: Boolean(fp),
      fingerprint: fp,
    };
  };

  return {
    mount,
    onSongChange,
    onFrame,
    flushIfReady,
    getLiveStatus,
    detectContradiction,
  };
};
