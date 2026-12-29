// Local dual-axis guardrail & scoring engine (zero AI calls).
// Filters candidates through pace (energy) × valence (mood) hard guardrails with
// a safe two-step relaxation fallback (`strict` -> `valence` -> `both`) when user
// bans exhaust the pool, then scores survivors on 5-axis closeness, tags, imagery
// keywords, energy range, 4-slot recent cooldown penalties, taste bias, and
// Casting Room preferences.

import { PROFILES } from './profiles.mjs';

const AXIS_WEIGHTS = { motion: 1.2, density: 0.6, warmth: 0.6, space: 0.8, story: 0.4 };
const TAG_FIT = 0.06;
const TAG_AVOID = 0.1;
const TAG_CAP = 0.18;
const KEYWORD_HIT = 0.06;
const KEYWORD_CAP = 0.12;
const DECISIVE_GAP = 0.08;
const DECISIVE_CONFIDENCE = 0.7;

export const COOLDOWN_PENALTIES = [0.45, 0.22, 0.1, 0.04];
const FAV_BOOST = 0.12;
const STRATEGY_BOOST = 0.08;
const RELAX_VALENCE_PENALTY = 0.15;
const RELAX_ENERGY_PENALTY = 0.3;

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const MELANCHOLIC_TERMS = ['伤感', '孤独', '离别', '暗黑', '悲伤', '凄凉', '哀伤', '痛苦'];
const UPBEAT_TERMS = ['俏皮', '庆祝', '夏天', '青春', '欢快', '快乐', '甜美', '元气'];
const OPTION_KEYS = new Set(['profileOf', 'isModMode', 'recentModes', 'tasteBiasMap', 'casting', 'audioFp', 'excludeIds']);

const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));
const round3 = (value) => Math.round(value * 1000) / 1000;

const normalizeAudioPace = (audioFp) => {
  const hint = audioFp?.ph ?? audioFp?.paceHint ?? null;
  if (hint === 'd' || hint === 'dynamic') return 'dynamic';
  if (hint === 's' || hint === 'static') return 'static';
  if (hint === 'm' || hint === 'medium') return 'medium';
  return null;
};

/**
 * Derives `(pace, valence)` for a song from its Step 1 brief (with deterministic
 * fallback for v1.1.0 / baseline cached briefs) and overrides `pace` when real
 * audio measurement contradicts lyrics-only estimation (e.g. sad lyrics + EDM drop).
 */
export const inferSongAxes = (brief, audioFp = null) => {
  const energy = Number(brief?.energy?.overall ?? 0.5);
  const motion = Number(brief?.visual?.motion ?? brief?.energy?.overall ?? 0.5);

  let textPace;
  if (VALID_PACES.includes(brief?.pace)) {
    textPace = brief.pace;
  } else if (energy >= 0.65 || motion >= 0.65) {
    textPace = 'dynamic';
  } else if (energy <= 0.35 && motion <= 0.35) {
    textPace = 'static';
  } else {
    textPace = 'medium';
  }

  let valence;
  if (VALID_VALENCES.includes(brief?.valence)) {
    valence = brief.valence;
  } else {
    const terms = [...(Array.isArray(brief?.tags) ? brief.tags : []), ...(Array.isArray(brief?.mood) ? brief.mood : [])];
    const hasMel = terms.some((t) => MELANCHOLIC_TERMS.some((m) => String(t).includes(m)));
    const hasUp = terms.some((t) => UPBEAT_TERMS.some((u) => String(t).includes(u)));
    const contrast = String(brief?.contrast ?? '');
    const isContrastDance = textPace === 'dynamic' && /欢快|轻快|舞曲|蹦迪|热闹/.test(contrast);
    if (hasMel && !hasUp && !isContrastDance) valence = 'melancholic';
    else if (hasUp && !hasMel) valence = 'upbeat';
    else valence = 'neutral';
  }

  const audioPace = normalizeAudioPace(audioFp);
  let pace = textPace;
  let audioOverrode = false;
  if (audioPace === 'dynamic' && textPace !== 'dynamic') {
    pace = 'dynamic';
    audioOverrode = true;
  } else if (audioPace === 'static' && textPace === 'dynamic') {
    pace = 'static';
    audioOverrode = true;
  }

  return { pace, valence, audioOverrode };
};

const axisCloseness = (visual, axes) => {
  if (!axes) return 0.5;
  let total = 0;
  let weights = 0;
  for (const [axis, weight] of Object.entries(AXIS_WEIGHTS)) {
    if (visual?.[axis] === undefined) continue;
    total += weight * Math.abs(clamp01(visual[axis]) - (Number(axes[axis]) || 0.5));
    weights += weight;
  }
  return weights > 0 ? 1 - total / weights : 0.5;
};

const energyFit = (energy, range) => {
  if (energy === undefined || energy === null || !Array.isArray(range)) return 0;
  const [low, high] = range;
  const value = clamp01(energy);
  if (value >= low && value <= high) return 0.04;
  return -0.4 * (value < low ? low - value : value - high);
};

const imageryText = (brief) => [
  ...(Array.isArray(brief?.imagery) ? brief.imagery : []),
  brief?.summary ?? '',
  brief?.arc ?? '',
].join(' ');

const violatesEnergyGuard = (songAxes, brief, profile) => {
  const modePace = profile.pace ?? 'medium';
  const modeValence = profile.valence ?? 'neutral';
  if (songAxes.pace === 'dynamic' && modePace === 'static') return true;
  const overall = Number(brief?.energy?.overall ?? (songAxes.pace === 'static' ? 0.25 : 0.5));
  if (songAxes.pace === 'static' && overall <= 0.35 && modePace === 'dynamic' && modeValence === 'upbeat') return true;
  return false;
};

const violatesValenceGuard = (songAxes, brief, profile) => {
  const modePace = profile.pace ?? 'medium';
  const modeValence = profile.valence ?? 'neutral';
  const contrast = String(brief?.contrast ?? '');
  const isContrastDance = songAxes.pace === 'dynamic' && /欢快|轻快|舞曲|蹦迪/.test(contrast);
  if (songAxes.valence === 'melancholic' && !isContrastDance && modeValence === 'upbeat') return true;
  if (songAxes.valence === 'upbeat' && modeValence === 'melancholic' && modePace === 'static') return true;
  return false;
};

/**
 * Picks up to `limit` top candidates for Step 2 while guaranteeing at least 2
 * candidates outside `recentModes[0..1]` whenever enough fresh candidates exist.
 */
export const pickTopCandidates = (ranked, recentModes = [], limit = 4) => {
  if (!Array.isArray(ranked) || ranked.length <= limit) return [...(ranked ?? [])];
  const chosen = ranked.slice(0, limit);
  const rest = ranked.slice(limit);
  const hot = new Set((recentModes ?? []).slice(0, 2));
  const minFresh = Math.min(2, ranked.filter((item) => !hot.has(item.id)).length);

  while (chosen.filter((item) => !hot.has(item.id)).length < minFresh) {
    const freshNext = rest.find((item) => !hot.has(item.id) && !chosen.some((c) => c.id === item.id));
    if (!freshNext) break;
    let replaceIdx = -1;
    for (let i = chosen.length - 1; i >= 0; i -= 1) {
      if (hot.has(chosen[i].id)) {
        replaceIdx = i;
        break;
      }
    }
    if (replaceIdx === -1) break;
    chosen.splice(replaceIdx, 1, freshNext);
  }
  return chosen;
};

export const rankModes = (brief, availableModes = [], options = {}) => {
  const isOpts = options && typeof options === 'object' && !Array.isArray(options)
    && (Object.keys(options).length === 0 || Object.keys(options).some((k) => OPTION_KEYS.has(k)));
  const opts = isOpts ? options : { tasteBiasMap: options ?? {} };

  const profileOf = opts.profileOf ?? ((id) => (PROFILES[id] ? { ...PROFILES[id], id, source: 'builtin' } : null));
  const isModMode = opts.isModMode ?? ((id) => !PROFILES[id] && String(id).startsWith('mod:'));
  const recentModes = Array.isArray(opts.recentModes) ? opts.recentModes : [];
  const tasteBiasMap = opts.tasteBiasMap ?? {};
  const casting = opts.casting ?? { strategy: 'balanced', prefs: {} };
  const excludeSet = new Set(Array.isArray(opts.excludeIds) ? opts.excludeIds : []);

  const songAxes = inferSongAxes(brief, opts.audioFp ?? null);
  const tags = new Set(Array.isArray(brief?.tags) ? brief.tags : []);
  const text = imageryText(brief);

  const banned = [];
  const unprofiled = [];
  const evaluated = [];

  for (const item of availableModes) {
    const id = typeof item === 'string' ? item : item?.id;
    if (!id || excludeSet.has(id)) continue;
    const pref = casting?.prefs?.[id];
    if (pref?.status === 'ban') {
      banned.push(id);
      continue;
    }
    const profile = profileOf(item);
    if (!profile) {
      unprofiled.push(id);
      continue;
    }
    if (profile.source === 'unknown') unprofiled.push(id);

    const closeness = axisCloseness(brief?.visual, profile.axes);
    const fitList = Array.isArray(profile.fit) ? profile.fit : [];
    const avoidList = Array.isArray(profile.avoid) ? profile.avoid : [];
    const fitHits = fitList.filter((tag) => tags.has(tag));
    const avoidHits = avoidList.filter((tag) => tags.has(tag));
    const tagScore = Math.max(-TAG_CAP, Math.min(TAG_CAP, fitHits.length * TAG_FIT - avoidHits.length * TAG_AVOID));
    const keywordHits = (profile.keywords ?? []).filter((word) => text.includes(word));
    const keywordScore = Math.min(KEYWORD_CAP, keywordHits.length * KEYWORD_HIT);
    const taste = Number(tasteBiasMap[id]) || 0;

    const baseScore = closeness
      + tagScore
      + keywordScore
      + energyFit(brief?.energy?.overall, profile.energy)
      - (Number(profile.penalty) || 0)
      + taste;

    const recentIdx = recentModes.indexOf(id);
    const cooldownPenalty = recentIdx >= 0 && recentIdx < COOLDOWN_PENALTIES.length ? COOLDOWN_PENALTIES[recentIdx] : 0;

    let castingBoost = 0;
    if (pref?.status === 'fav') castingBoost += FAV_BOOST;
    if (casting?.strategy === 'mod' && isModMode(item)) castingBoost += STRATEGY_BOOST;
    else if (casting?.strategy === 'builtin' && !isModMode(item)) castingBoost += STRATEGY_BOOST;
    castingBoost = round3(castingBoost);

    evaluated.push({
      id,
      baseScore: round3(baseScore),
      cooldownPenalty,
      castingBoost,
      profile,
      badEnergy: violatesEnergyGuard(songAxes, brief, profile),
      badValence: violatesValenceGuard(songAxes, brief, profile),
      why: {
        closeness: Math.round(closeness * 100) / 100,
        fit: [...fitHits, ...keywordHits.map((word) => `「${word}」`)],
        avoid: avoidHits,
        ...(taste ? { taste } : {}),
      },
    });
  }

  // Emergency safety net: if user banned every single mode on the host, unban the first available one.
  if (evaluated.length === 0 && banned.length > 0) {
    const fallbackId = banned[0];
    const fallbackProfile = profileOf(fallbackId);
    if (fallbackProfile) {
      evaluated.push({
        id: fallbackId,
        baseScore: 0.5,
        cooldownPenalty: 0,
        castingBoost: 0,
        profile: fallbackProfile,
        badEnergy: false,
        badValence: false,
        why: { closeness: 0.5, fit: [], avoid: [] },
      });
    }
  }

  const minNeeded = Math.min(2, evaluated.length);
  const strictList = evaluated.filter((item) => !item.badEnergy && !item.badValence);
  let selected;
  let guardRelaxed = 'none';

  if (strictList.length >= minNeeded) {
    selected = strictList.map((item) => ({ ...item, guardPenalty: 0 }));
  } else {
    const valenceRelaxedList = evaluated.filter((item) => !item.badEnergy);
    if (valenceRelaxedList.length >= minNeeded) {
      guardRelaxed = 'valence';
      selected = valenceRelaxedList.map((item) => ({
        ...item,
        guardPenalty: item.badValence ? RELAX_VALENCE_PENALTY : 0,
      }));
    } else {
      guardRelaxed = 'both';
      selected = evaluated.map((item) => ({
        ...item,
        guardPenalty: item.badEnergy
          ? RELAX_ENERGY_PENALTY
          : (item.badValence ? RELAX_VALENCE_PENALTY : 0),
      }));
    }
  }

  const ranked = selected
    .map(({ badEnergy, badValence, ...item }) => ({
      ...item,
      score: round3(item.baseScore + item.castingBoost - item.cooldownPenalty - item.guardPenalty),
    }))
    .sort((a, b) => b.score - a.score);

  const gap = ranked.length > 1 ? ranked[0].score - ranked[1].score : 1;
  const decisive = gap >= DECISIVE_GAP && clamp01(brief?.confidence) >= DECISIVE_CONFIDENCE && guardRelaxed === 'none';

  return { ranked, guardRelaxed, songAxes, banned, unprofiled, decisive };
};
