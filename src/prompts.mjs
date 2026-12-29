// Two-step prompt builders & response sanitizers.
// Fixed system prompts come first to maximize provider-side prompt cache hits.
// Step 1 produces a dual-axis song brief (`pace` + `valence`); Step 2 is fully
// decoupled from static `PROFILES` (works for all 20 builtin modes + any third-party
// mod) and emits primary `mode` + backup `altMode`/`altParams` + `animationIntensity`
// in one call with strict hallucination guards.

import { TAGS, PROFILES } from './profiles.mjs';
import { paramSpecLine, effectSpecLines } from './params.mjs';

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const VALID_TAGS = new Set(TAGS);

const clamp01 = (val, fallback = 0.5) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(Math.min(1, Math.max(0, num)) * 100) / 100 : fallback;
};

// ---------------------------------------------------------------- step 1: brief

export const BRIEF_SYSTEM = [
  '你是音乐分析师，为一个歌词动画导演写“歌曲简报”。',
  '你会收到歌曲信息、歌词的结构数据和带时间的完整歌词（C 表示副歌，V 表示其他段落），有时还有播放器主题描述和实测音频特征。',
  '如果你认识这首歌，请结合你对它的编曲、BPM、鼓点和演唱的真实了解；不认识就依据歌词、结构数据和实测音频特征，不要编造。',
  '结构数据里 charsPerSecond 是演唱时每秒的字数：说唱通常在 6 以上，抒情慢歌通常在 3 以下。',
  '',
  '请重点判定双轴护栏属性：',
  '- pace（律动动静分档）："static"（极静慢歌/钢琴独白/极低鼓点）、"medium"（中速叙事/常规抒情流行）、"dynamic"（高能炸裂/快节奏摇滚电音说唱/强鼓点舞曲）。',
  '- valence（情绪极性分档）："melancholic"（悲伤/暗郁/孤独/痛楚）、"neutral"（中性叙事/百搭/史诗/哲思）、"upbeat"（欢快/明亮/俏皮/庆典/甜美）。',
  '特别注意分辨“丧词炸曲/反差快歌”（如悲伤歌词配高能快节奏编曲，像《夜に駆ける》）：此时 pace 必须按真实编曲标为 "dynamic"，并把词曲反差写进 contrast！',
  '',
  `tags 只能从这个列表里选 3~6 个：${TAGS.join('、')}`,
  '',
  '只输出一个 JSON 对象，不要任何其他文字：',
  '{',
  '  "summary": "不超过 60 字，这首歌给人的画面感",',
  '  "pace": "static | medium | dynamic",',
  '  "valence": "melancholic | neutral | upbeat",',
  '  "mood": ["2~4 个情绪词"],',
  '  "tags": ["从列表中选"],',
  '  "arc": "能量走势，一句话",',
  '  "contrast": "旋律与歌词的反差；没有就写空字符串",',
  '  "imagery": ["2~4 个核心意象"],',
  '  "energy": { "overall": 0~1, "verse": 0~1, "chorus": 0~1 },',
  '  "visual": { "motion": 0~1, "density": 0~1, "warmth": 0~1, "space": 0~1, "story": 0~1 },',
  '  "known": true 或 false（你是否认识这首歌）,',
  '  "confidence": 0~1（你对这份判断的把握）',
  '}',
  'visual 的含义：motion 画面运动量；density 同屏文字与装饰的多少；warmth 冷峻科技(0)到温暖有机(1)；space 平面海报(0)到纵深三维(1)；story 逐句叙事感的强弱。',
].join('\n');

export const buildBriefUser = (context, audioSummary = '') => {
  const lines = [
    `歌名：${context.title || '(未知)'}`,
    `歌手：${context.artist || '(未知)'}`,
    `专辑：${context.album || '(未知)'}`,
  ];
  if (context.theme) lines.push(`播放器主题：${context.theme.name}——${context.theme.description}`);
  const audioLine = String(audioSummary || context.audioSummary || '').trim();
  if (audioLine) lines.push(`实测音频特征：${audioLine}`);
  lines.push(`结构数据：${JSON.stringify(context.structure)}`);
  lines.push('', context.instrumental ? '（这首歌没有歌词，可能是纯音乐）' : `歌词：\n${context.lyrics}`);
  return lines.join('\n');
};

export const buildBriefMessages = (songCtx, audioSummary = '') => [
  { role: 'system', content: BRIEF_SYSTEM },
  { role: 'user', content: buildBriefUser(songCtx, audioSummary) },
];

export const parseBrief = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    summary: String(src.summary ?? '').slice(0, 80),
    ...(VALID_PACES.includes(src.pace) ? { pace: src.pace } : {}),
    ...(VALID_VALENCES.includes(src.valence) ? { valence: src.valence } : {}),
    mood: (Array.isArray(src.mood) ? src.mood : []).map((m) => String(m).trim()).filter(Boolean).slice(0, 4),
    tags: (Array.isArray(src.tags) ? src.tags : []).filter((t) => VALID_TAGS.has(t)).slice(0, 6),
    arc: String(src.arc ?? '').slice(0, 60),
    contrast: String(src.contrast ?? '').slice(0, 60),
    imagery: (Array.isArray(src.imagery) ? src.imagery : []).map((m) => String(m).trim()).filter(Boolean).slice(0, 4),
    energy: {
      overall: clamp01(src.energy?.overall, 0.5),
      verse: clamp01(src.energy?.verse, 0.4),
      chorus: clamp01(src.energy?.chorus, 0.6),
    },
    visual: {
      motion: clamp01(src.visual?.motion, 0.5),
      density: clamp01(src.visual?.density, 0.5),
      warmth: clamp01(src.visual?.warmth, 0.5),
      space: clamp01(src.visual?.space, 0.5),
      story: clamp01(src.visual?.story, 0.5),
    },
    known: Boolean(src.known),
    confidence: clamp01(src.confidence, 0.5),
  };
};

// ---------------------------------------------------------------- step 2: decision

export const DECIDE_SYSTEM = [
  '你是歌词动画导演。根据“歌曲简报”和实测听感线索，从候选模式中为这首歌选定 1 个主选模式（mode）和 1 个同气质备选模式（altMode，用于连播防撞车），并设定参数、鼓点效果与全局动效强度。',
  '',
  '规则：',
  '1. 一歌一景、拒绝连撞：如果给出了“上一首刚用过的模式”，主选 mode 请主动避开它，优先从其他高贴合候选中挑选，让每首歌都有新鲜画面。',
  '2. 动静与悲喜严丝合缝：高能动感歌曲必须选动态感匹配的舞台；悲伤克制歌曲严禁选欢快甜腻模式。',
  '3. altMode（备选模式）必须从候选列表中选一个不同于 mode、但同样契合本首歌气质的第二选择；如果 altMode 是内置有参模式，顺带在 altParams 给 2~3 个贴合参数（第三方模组留空 {}）。',
  '4. params 只放主选 mode 的合法参数（2~5 个）；第三方模组无需调参（params 填 {}）。形如 key(…)[需 X=Y] 的参数必须同时把开关 X=Y 写进 params。',
  '5. 如果候选附有“鼓点效果”，在 "beatEffects"（兼容旧键名 "effects"）中决定开关和强度(0~2，1 为默认)；若标注了 [分部 parts: ...]，只输出 parts 映射（如 { "on": true, "parts": { "rain": 1.2 } }），不要填 strength；安静无鼓歌关掉。没有附效果则输出 {}。',
  '6. animationIntensity（全局动效强度）只能是 "calm"（宁静克制，适合慢歌/悲歌/独白）、"normal"（自然均衡）、"chaotic"（狂热爆发，适合高能电音/摇滚/快节奏副歌）。',
  '7. 如果给出了“用户口味”，那是用户亲自做过的修改，优先级高于通用审美；给出了“这次要避开的模式”则绝不可选它。',
  '',
  '只输出一个 JSON 对象，不要任何其他文字：',
  '{',
  '  "mode": "主选模式 id",',
  '  "params": { "键": 值 },',
  '  "beatEffects": { "效果 id": { "on": true, "strength": 1 } },',
  '  "animationIntensity": "calm | normal | chaotic",',
  '  "altMode": "不同于 mode 的同气质备选模式 id",',
  '  "altParams": { "键": 值 },',
  '  "reason": "不超过 40 字大白话，为什么这个画面贴合这首歌",',
  '  "confidence": 0~1',
  '}',
].join('\n');

const resolveCandidateProfile = (candidate) => {
  if (candidate?.profile) return candidate.profile;
  if (PROFILES[candidate?.id]) return { ...PROFILES[candidate.id], id: candidate.id, source: 'builtin' };
  return {
    id: candidate?.id ?? 'unknown',
    name: candidate?.modeInfo?.label || candidate?.label || candidate?.id || '未知模式',
    host: '第三方歌词动画模组',
    fit: [],
    avoid: [],
    knobs: {},
    source: 'unknown',
  };
};

const profileBlock = (candidate, effects = []) => {
  const id = candidate.id;
  const profile = resolveCandidateProfile(candidate);
  const modeInfo = candidate.modeInfo ?? null;
  const isMod = modeInfo ? modeInfo.kind === 'mod' : (!PROFILES[id] && String(id).startsWith('mod:'));
  const hostTuning = modeInfo?.tuning;
  const hasHostTuning = hostTuning && typeof hostTuning === 'object' && Object.keys(hostTuning).length > 0;
  const staticKnobs = Object.entries(profile.knobs ?? {});

  let spec = '';
  if (hasHostTuning) {
    spec = paramSpecLine(id, hostTuning);
  } else if (!modeInfo && staticKnobs.length > 0) {
    spec = paramSpecLine(id, staticKnobs.map(([key]) => key));
  }

  const rows = [
    `### ${id}（${profile.name || modeInfo?.label || id}${typeof candidate.score === 'number' ? `，贴合度 ${candidate.score.toFixed(2)}` : ''}）`,
    `画面：${profile.host || modeInfo?.label || id}`,
    `适合：${(profile.fit ?? []).join('、') || '通用'}；不适合：${(profile.avoid ?? []).join('、') || '—'}`,
  ];

  if (spec) {
    rows.push(`可调参数：${spec}`);
    const visibleKnobs = hasHostTuning ? staticKnobs.filter(([key]) => key in hostTuning) : staticKnobs;
    rows.push(...visibleKnobs.map(([key, effect]) => `- ${key}：${effect}`));
  } else if (isMod) {
    rows.push('可调参数：第三方模组无需调参（params 留空 {}）');
  } else {
    rows.push('可调参数：无（只选模式即可）');
  }

  const fxList = Array.isArray(effects) && effects.length > 0
    ? effects
    : (Array.isArray(modeInfo?.beatEffects) ? modeInfo.beatEffects : []);
  if (fxList.length > 0) {
    const fxText = effectSpecLines(id, fxList);
    if (fxText) rows.push('鼓点效果（智能动感）：', ...(Array.isArray(fxText) ? fxText : [fxText]));
  }
  return rows.join('\n');
};

export const buildDecideUser = ({
  brief,
  title = '',
  artist = '',
  candidates = [],
  others = [],
  previous = null,
  recentModes = [],
  userHint = '',
  effects = {},
  taste = null,
  avoid = null,
  audioSummary = '',
  guardRelaxed = 'none',
}) => {
  const lines = [
    `歌曲：${title} - ${artist}`,
    `简报：${JSON.stringify(brief)}`,
  ];
  if (audioSummary) lines.push(`实测音频特征：${audioSummary}`);
  if (guardRelaxed && guardRelaxed !== 'none') {
    lines.push(`选角提示：由于用户屏蔽了较多模式，已适度放宽${guardRelaxed === 'valence' ? '情绪' : '情绪与动静'}筛选，请在剩余候选中挑最稳妥的一项并如实说明。`);
  }
  if (userHint) lines.push(`用户偏好：${userHint}`);
  if (taste && (taste.summary || taste.examples?.length)) {
    lines.push('用户口味（从用户过去的修改学到的）：');
    if (taste.summary) lines.push(`- 整体：${taste.summary}`);
    for (const example of taste.examples ?? []) lines.push(`- ${example}`);
  }
  if (avoid) lines.push(`这次要避开的模式：${avoid}（用户刚说不合适）`);
  if (previous) lines.push(`这首歌上次的选择：${previous.mode}${previous.reason ? `（${previous.reason}）` : ''}`);
  if (recentModes.length > 0) {
    lines.push(`上一首刚用过的模式（优先避开防连撞）：${recentModes[0]}`);
    if (recentModes.length > 1) lines.push(`最近用过的模式（新→旧）：${recentModes.join('、')}`);
  }
  lines.push('', '候选模式：', ...candidates.map((candidate) => profileBlock(candidate, effects[candidate.id] ?? [])));
  if (others.length > 0) lines.push('', `其他模式：${others.map((mode) => `${mode.id}（${mode.label}）`).join('、')}`);
  return lines.join('\n');
};

export const buildDecideMessages = (brief, candidates, allOthers = [], opts = {}) => [
  { role: 'system', content: DECIDE_SYSTEM },
  {
    role: 'user',
    content: buildDecideUser({
      brief,
      candidates,
      others: allOthers,
      ...opts,
    }),
  },
];

export const parseDecision = (raw, validModeSet = null) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const valid = validModeSet instanceof Set
    ? validModeSet
    : (Array.isArray(validModeSet) ? new Set(validModeSet) : null);
  const checkMode = (id) => (typeof id === 'string' && id.trim() && (!valid || valid.size === 0 || valid.has(id)) ? id : null);

  const mode = checkMode(src.mode);
  const rawAlt = checkMode(src.altMode);
  const altMode = rawAlt && rawAlt !== mode ? rawAlt : null;
  const rawIntensity = src.animationIntensity ?? src.intensity;
  const animationIntensity = VALID_INTENSITIES.includes(rawIntensity) ? rawIntensity : 'normal';
  const params = src.params && typeof src.params === 'object' && !Array.isArray(src.params) ? src.params : {};
  const altParams = altMode && src.altParams && typeof src.altParams === 'object' && !Array.isArray(src.altParams)
    ? src.altParams
    : {};
  const rawFx = src.beatEffects ?? src.effects;
  const beatEffects = rawFx && typeof rawFx === 'object' && !Array.isArray(rawFx) ? rawFx : {};

  return {
    mode,
    params,
    beatEffects,
    animationIntensity,
    altMode,
    altParams,
    reason: typeof src.reason === 'string' ? src.reason.trim().slice(0, 60) : '',
    confidence: clamp01(src.confidence, 0.7),
  };
};

// ---------------------------------------------------------------- manual switch tuning

export const TUNE_SYSTEM = [
  '你是歌词动画导演。用户已经亲自为这首歌选定了歌词动画模式，模式不能改；你只需要根据“歌曲简报”给出这个模式的参数，让画面更贴合这首歌。',
  '',
  '规则：',
  '1. params 的键名和范围必须来自给出的清单。只给 2~5 个你确信能让画面更贴合这首歌的参数。',
  '2. 形如 key(…)[需 X=Y] 的参数只在开关 X=Y 时生效，要改它就把开关一起写进 params；形如 key(…)[需效果 X 开] 的参数只在效果 X 打开时生效。',
  '3. 如果附有“鼓点效果”，在 "beatEffects"（或 "effects"）里决定开关和强度(0~2，1 为默认)；带 [分部 parts] 的效果只填 parts 不填 strength；安静无鼓歌关掉。没有附效果就不要输出 effects。',
  '',
  '只输出一个 JSON 对象，不要任何其他文字：',
  '{ "params": { "键": 值 }, "beatEffects": { "效果 id": { "on": true, "strength": 1 } }, "reason": "不超过 30 字，这些参数为什么贴合这首歌" }',
].join('\n');

export const buildTuneUser = ({ brief, title = '', artist = '', mode, modeInfo = null, profile = null, effects = [], userHint = '', audioSummary = '' }) => {
  const lines = [
    `歌曲：${title} - ${artist}`,
    `简报：${JSON.stringify(brief)}`,
  ];
  if (audioSummary) lines.push(`实测音频特征：${audioSummary}`);
  if (userHint) lines.push(`用户偏好：${userHint}`);
  const id = mode ?? modeInfo?.id;
  lines.push('', '用户选定的模式：', profileBlock({ id, modeInfo, profile }, effects));
  return lines.join('\n');
};

export const buildManualTuneMessages = (brief, modeInfo, profile, opts = {}) => [
  { role: 'system', content: TUNE_SYSTEM },
  {
    role: 'user',
    content: buildTuneUser({
      brief,
      mode: modeInfo?.id ?? profile?.id,
      modeInfo,
      profile,
      ...opts,
    }),
  },
];
