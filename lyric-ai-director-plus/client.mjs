// 花笺出品 · AI 歌词舞台总控 2.0.1 — built from src/ by dev/build.mjs; edit src/, not this file.
// Source modules are kept in separate scopes below, in dependency order.

// ---- src/params.mjs
const __params = (() => {
// Dynamic host schema + static Chinese semantic enrichment for builtin modes.
// Folia's `folium.visualizer.listModes()` is the sole runtime authority for
// writable tuning keys, ranges/choices, and beat effects (including `parts`).
// Static tables below enrich builtin knobs with Chinese explanations and switch
// dependency gates (`PARAM_GATES` / `EFFECT_GATES`).

const MODE_PARAMS = {
  classic: {
    params: {
      enableWordRotation: { kind: 'boolean', zh: '逐字旋转' },
      breathingFloatMultiplier: { kind: 'number', min: 0, max: 2, zh: '呼吸浮动' },
      wordSpacing: { kind: 'number', min: 0, max: 2, zh: '词间距' },
      useLegacyLayout: { kind: 'boolean', zh: '旧版排版' },
    },
  },
  cadenza: {
    params: {
      fontScale: { kind: 'number', min: 0.6, max: 2, zh: '字号' },
      widthRatio: { kind: 'number', min: 0.3, max: 1, zh: '行宽占比' },
      motionAmount: { kind: 'number', min: 0, max: 2, zh: '运动量' },
      glowIntensity: { kind: 'number', min: 0, max: 2, zh: '光晕强度' },
    },
  },
  partita: {
    params: {
      showGuideLines: { kind: 'boolean', zh: '参考线' },
      useSemanticLayout: { kind: 'boolean', zh: '语义排版' },
      staggerMin: { kind: 'number', min: 0, max: 180, zh: '入场错开下限' },
      staggerMax: { kind: 'number', min: 0, max: 180, zh: '入场错开上限' },
    },
  },
  fume: {
    params: {
      hidePrintSymbols: { kind: 'boolean', zh: '隐藏印刷符号' },
      disableGeometricBackground: { kind: 'boolean', zh: '关闭几何背景' },
      backgroundObjectOpacity: { kind: 'number', min: 0, max: 1, zh: '背景元素不透明度' },
      textHoldRatio: { kind: 'number', min: 0, max: 1, zh: '文字停留比例' },
      cameraTrackingMode: { kind: 'select', options: ['stepped', 'smooth'], zh: '镜头跟随' },
      cameraSpeed: { kind: 'number', min: 0.55, max: 1.85, zh: '镜头速度' },
      glowIntensity: { kind: 'number', min: 0, max: 1.8, zh: '辉光强度' },
      heroScale: { kind: 'number', min: 0.82, max: 1.32, zh: '主字缩放' },
    },
  },
  claddagh: {
    params: {
      focusScaleRatio: { kind: 'number', min: 0, max: 1.5, zh: '聚焦缩放' },
      radiusScale: { kind: 'number', min: 0.5, max: 1.5, zh: '环半径' },
      ellipseTiltDeg: { kind: 'number', min: 0, max: 60, zh: '环倾角' },
      showAxisLine: { kind: 'boolean', zh: '轴线' },
      letterSpacingOffset: { kind: 'number', min: -5, max: 20, zh: '字距偏移' },
    },
  },
  cappella: {
    params: {
      showEmoMessages: { kind: 'boolean', zh: '表情消息' },
      emojiPackSource: { kind: 'select', options: ['builtin', 'custom'], zh: '表情包来源' },
      avatarSource: { kind: 'select', options: ['builtin', 'cover', 'color', 'custom'], zh: '头像来源' },
    },
  },
  tilt: {
    params: {
      splitProbability: { kind: 'number', min: 0, max: 1, zh: '裂开概率' },
      tiltStyleProbability: { kind: 'number', min: 0, max: 1, zh: '倾斜样式概率' },
      colorScheme: { kind: 'select', options: ['default', 'swap', 'accentAll', 'primaryAll'], zh: '配色方案' },
    },
  },
  monet: {
    params: {
      keywordColoringEnabled: { kind: 'boolean', zh: '关键词着色' },
      audioStyle: { kind: 'select', options: ['bar', 'line'], zh: '音频样式' },
      showDescription: { kind: 'boolean', zh: '显示简介' },
      showAudioVisualization: { kind: 'boolean', zh: '音频可视化' },
      fontScale: { kind: 'number', min: 0.7, max: 1.5, zh: '字号' },
      portraitStyle: { kind: 'select', options: ['square', 'rectangular'], zh: '封面样式' },
    },
  },
  diorama: {
    params: {
      cameraSpeed: { kind: 'number', min: 0.55, max: 1.85, zh: '镜头速度' },
      motionAmount: { kind: 'number', min: 0.4, max: 1.6, zh: '运动量' },
      audioReactivity: { kind: 'number', min: 0, max: 1.5, zh: '音频响应' },
      particleScale: { kind: 'number', min: 0.65, max: 1.6, zh: '粒子缩放' },
      showParticles: { kind: 'boolean', zh: '显示粒子' },
      glowEnabled: { kind: 'boolean', zh: '普通辉光跟唱' },
      glowIntensity: { kind: 'number', min: 0.1, max: 1.5, zh: '辉光强度' },
      soulEnabled: { kind: 'boolean', zh: '灵魂出窍跟唱' },
      soulIntensity: { kind: 'number', min: 0.1, max: 1.5, zh: '灵魂出窍强度' },
      gradientEnabled: { kind: 'boolean', zh: '渐变跟唱' },
      gradientIntensity: { kind: 'number', min: 0.1, max: 1.5, zh: '渐变强度' },
      keywordColoringEnabled: { kind: 'boolean', zh: '关键词着色' },
      soulActiveEnabled: { kind: 'boolean', zh: '当前字跟随漂移' },
      particleGlowEnabled: { kind: 'boolean', zh: '粒子光晕' },
      particleGlowIntensity: { kind: 'number', min: 0.1, max: 1.5, zh: '粒子光晕强度' },
    },
  },
  pendolo: {
    params: {
      arcRadius: { kind: 'number', min: 0.25, max: 0.8, zh: '弧半径' },
      arcAngleDeg: { kind: 'number', min: 40, max: 160, zh: '弧角度' },
      tickSnappiness: { kind: 'number', min: 0.5, max: 2, zh: '走时干脆度' },
      activeScale: { kind: 'number', min: 1, max: 1.6, zh: '当前行缩放' },
      showGearDecor: { kind: 'select', options: ['none', 'subtle', 'full'], zh: '齿轮装饰' },
      showCenterGradient: { kind: 'boolean', zh: '中心渐变' },
      showCoverOnWatchFace: { kind: 'boolean', zh: '表盘显示封面' },
      enableLineGlow: { kind: 'boolean', zh: '行发光' },
    },
  },
  sonnet: {
    params: {
      cameraIntensity: { kind: 'number', min: 0, max: 2, zh: '相机强度' },
      typographyMotion: { kind: 'number', min: 0, max: 2, zh: '字体运动' },
      mgDensity: { kind: 'number', min: 0, max: 2, zh: '动图密度' },
      showOnlyText: { kind: 'boolean', zh: '只显示文字' },
      showGuide: { kind: 'boolean', zh: '参考线' },
      showBackgroundMg: { kind: 'boolean', zh: '背景动图' },
      showFixedGeo: { kind: 'boolean', zh: '固定几何' },
      showGiantDecorativeText: { kind: 'boolean', zh: '巨型装饰字' },
      showBackgroundDecor: { kind: 'boolean', zh: '背景装饰' },
      enableTransitions: { kind: 'boolean', zh: '转场' },
      outerFrameMode: { kind: 'select', options: ['none', 'frame', 'full'], zh: '外框' },
      textureResolution: { kind: 'number', min: 0.5, max: 4, zh: '纹理分辨率' },
      postProcessEnabled: { kind: 'boolean', zh: '后处理总开关' },
      postProcessGrain: { kind: 'number', min: 0, max: 1, zh: '胶片颗粒' },
      postProcessContrast: { kind: 'number', min: 0, max: 1, zh: '对比度' },
      postProcessRgbShift: { kind: 'number', min: 0, max: 1, zh: 'RGB 偏移' },
      postProcessHalftone: { kind: 'number', min: 0, max: 1, zh: '半调网屏' },
      postProcessVignette: { kind: 'number', min: 0, max: 2, zh: '暗角' },
      postProcessLensDistortion: { kind: 'number', min: 0, max: 2, zh: '镜头畸变' },
      postProcessLensDispersion: { kind: 'number', min: 0, max: 1, zh: '镜头色散' },
    },
  },
  tempera: {
    params: {
      cameraIntensity: { kind: 'number', min: 0, max: 2, zh: '相机强度' },
      glyphMotion: { kind: 'number', min: 0, max: 2, zh: '逐字入场' },
      wholeLineLyrics: { kind: 'boolean', zh: '整行不切分' },
      glyphSettleStretch: { kind: 'number', min: 0, max: 1, zh: '逐字入场时序' },
      depthOfField: { kind: 'number', min: 0, max: 2, zh: '景深' },
      depthPan: { kind: 'number', min: 0, max: 2, zh: '镜头平移' },
      glyphDepth: { kind: 'number', min: 0, max: 2, zh: '歌词远近' },
      colorMode: { kind: 'select', options: ['duo', 'mono', 'gradient'], zh: '配色模式' },
      showBlocks: { kind: 'boolean', zh: '色块' },
      showDecor: { kind: 'boolean', zh: '装饰' },
      showCornerMarks: { kind: 'boolean', zh: '角标' },
      textInversion: { kind: 'boolean', zh: '文字动态反色' },
      enableTransitions: { kind: 'boolean', zh: '转场' },
      textureResolution: { kind: 'number', min: 0.5, max: 4, zh: '纹理分辨率' },
      postProcessEnabled: { kind: 'boolean', zh: '后处理总开关' },
      postProcessGrain: { kind: 'number', min: 0, max: 1, zh: '颗粒' },
      postProcessContrast: { kind: 'number', min: 0, max: 1, zh: '对比度' },
      postProcessRgbShift: { kind: 'number', min: 0, max: 1, zh: 'RGB 偏移' },
      postProcessVignette: { kind: 'number', min: 0, max: 2, zh: '暗角' },
      postProcessLensDistortion: { kind: 'number', min: 0, max: 2, zh: '镜头畸变' },
    },
  },
  lumiere: {
    params: {
      lightIntensity: { kind: 'number', min: 0.3, max: 2, zh: '光强' },
      audioResponse: { kind: 'number', min: 0, max: 2, zh: '随音乐变亮' },
      fogDensity: { kind: 'number', min: 0, max: 2, zh: '烟雾浓度' },
      fogOctaves: { kind: 'number', min: 2, max: 6, zh: '烟雾细节' },
      moteAmount: { kind: 'number', min: 0, max: 2, zh: '浮尘数量' },
      bloom: { kind: 'number', min: 0, max: 2, zh: '图形辉光' },
      textBloom: { kind: 'number', min: 0, max: 2, zh: '文字辉光' },
      unlitOpacity: { kind: 'number', min: 0.05, max: 0.6, zh: '未唱字透明度' },
      darkField: { kind: 'number', min: 0, max: 1, zh: '暗场强度' },
      decay: { kind: 'number', min: 0, max: 2, zh: '崩解强度' },
      echo: { kind: 'number', min: 0, max: 2, zh: '背景歌词亮度' },
      windowNeighbors: { kind: 'select', options: [1, 2], zh: '邻行数' },
      lineArt: { kind: 'boolean', zh: '线稿' },
      frontBokeh: { kind: 'boolean', zh: '前景散景' },
      trails: { kind: 'boolean', zh: '轨迹线' },
      seamlessTransitions: { kind: 'boolean', zh: '无缝转场' },
      overlayFrame: { kind: 'boolean', zh: '画框' },
      textOnly: { kind: 'boolean', zh: '仅歌词文字' },
      keywordColors: { kind: 'boolean', zh: '关键词着色' },
      themeIcons: { kind: 'boolean', zh: '主题图标' },
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
      renderQuality: { kind: 'select', options: ['full', 'balanced', 'low'], zh: '画质' },
    },
  },
  machi: {
    params: {
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
      cameraIntensity: { kind: 'number', min: 0, max: 2, zh: '移轴运镜力度' },
      depthOfField: { kind: 'number', min: 0, max: 2, zh: '微缩景深' },
    },
  },
  nebbia: {
    params: {
      fogDensity: { kind: 'number', min: 0, max: 2, zh: '车窗雾气浓度' },
      rainAmount: { kind: 'number', min: 0, max: 2, zh: '雨滴密度' },
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
    },
  },
  metaphor: {
    params: {
      halftone: { kind: 'number', min: 0, max: 1, zh: '半调网点' },
      grain: { kind: 'number', min: 0, max: 1, zh: '粗颗粒' },
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
    },
  },
  tune: {
    params: {
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
    },
  },
  miro: {
    params: {
      snowNight: { kind: 'boolean', zh: '雪夜模式' },
      rippleIntensity: { kind: 'number', min: 0, max: 2, zh: '纸面波纹强度' },
      themeColorMix: { kind: 'number', min: 0, max: 1, zh: '主题色占比' },
    },
  },
  still: { params: {} },
  hanabi: { params: {} },
};

const PARAM_GATES = {
  classic: {
    wordSpacing: { key: 'useLegacyLayout', mustBe: false },
  },
  cappella: {
    emojiPackSource: { key: 'showEmoMessages', mustBe: true },
  },
  monet: {
    audioStyle: { key: 'showAudioVisualization', mustBe: true },
  },
  pendolo: {
    enableLineGlow: { key: 'showGearDecor', not: 'none', setTo: 'subtle' },
  },
  sonnet: {
    postProcessGrain: { key: 'postProcessEnabled', mustBe: true },
    postProcessContrast: { key: 'postProcessEnabled', mustBe: true },
    postProcessRgbShift: { key: 'postProcessEnabled', mustBe: true },
    postProcessHalftone: { key: 'postProcessEnabled', mustBe: true },
    postProcessVignette: { key: 'postProcessEnabled', mustBe: true },
    postProcessLensDistortion: { key: 'postProcessEnabled', mustBe: true },
    postProcessLensDispersion: { key: 'postProcessEnabled', mustBe: true },
    mgDensity: [
      { key: 'showBackgroundMg', mustBe: true },
      { key: 'showOnlyText', mustBe: false },
    ],
    showBackgroundMg: { key: 'showOnlyText', mustBe: false },
    showFixedGeo: { key: 'showOnlyText', mustBe: false },
    showBackgroundDecor: { key: 'showOnlyText', mustBe: false },
    showGuide: { key: 'showOnlyText', mustBe: false },
    outerFrameMode: { key: 'showOnlyText', mustBe: false },
  },
  tempera: {
    postProcessGrain: { key: 'postProcessEnabled', mustBe: true },
    postProcessContrast: { key: 'postProcessEnabled', mustBe: true },
    postProcessRgbShift: { key: 'postProcessEnabled', mustBe: true },
    postProcessVignette: { key: 'postProcessEnabled', mustBe: true },
    postProcessLensDistortion: { key: 'postProcessEnabled', mustBe: true },
  },
  diorama: {
    particleGlowIntensity: { key: 'particleGlowEnabled', mustBe: true },
    glowIntensity: { key: 'glowEnabled', mustBe: true },
    soulIntensity: { key: 'soulEnabled', mustBe: true },
    soulActiveEnabled: { key: 'soulEnabled', mustBe: true },
    gradientIntensity: { key: 'gradientEnabled', mustBe: true },
  },
  lumiere: {
    themeIcons: { key: 'textOnly', mustBe: false },
    echo: { key: 'textOnly', mustBe: false },
    frontBokeh: { key: 'textOnly', mustBe: false },
    lineArt: { key: 'textOnly', mustBe: false },
    moteAmount: { key: 'textOnly', mustBe: false },
    bloom: { key: 'textOnly', mustBe: false },
    fogDensity: { key: 'textOnly', mustBe: false },
    fogOctaves: { key: 'textOnly', mustBe: false },
    overlayFrame: { key: 'textOnly', mustBe: false },
    renderQuality: { key: 'textOnly', mustBe: false },
  },
};

const EFFECT_GATES = {
  tempera: { depthOfField: 'tempera.inkFlash', depthPan: 'tempera.inkFlash', glyphDepth: 'tempera.inkFlash' },
};

const BEAT_EFFECTS = {
  'tempera.inkFlash': { zh: '墨染奥行', source: 'drums',
    effect: '底鼓、军鼓打下时一团强调色墨渍晕开；同时给画面加景深、镜头平移和歌词远近（depthOfField/depthPan/glyphDepth 只在它开着时生效）' },
  'sonnet.lensTear': { zh: '推镜裂光', source: 'beats', effect: '每拍镜头推近，小节第一拍画面撕裂并泛起辉光，很冲' },
  'diorama.ripple': { zh: '水镜涟漪', source: 'beats', effect: '粒子每拍泛起涟漪，小节第一拍大涟漪，正在唱的字随拍跳动' },
  'pendolo.drumhead': { zh: '仿真鼓面', source: 'drums', effect: '底鼓让表盘鼓起、重拍震屏，军鼓让表盘倾斜，镲片点亮刻度' },
  'hanabi.beatBursts': { zh: '随拍烟花', source: 'beats', effect: '每拍天空开一朵小烟花，小节第一拍升空大烟花，拍越重开得越大' },
  'hanabi.beatPulse': { zh: '随拍推镜', source: 'beats', effect: '整个画面每拍推近一下、轻轻一摆，小节第一拍推得更深' },
  'machi.neonPulse': { zh: '霓虹脉动', source: 'beats', effect: '微缩街景的霓虹招牌随节拍呼吸明灭' },
  'machi.drumRipple': { zh: '鼓声涟漪', source: 'drums', effect: '街面水洼随底鼓与军鼓泛开涟漪' },
  'machi.screenFlash': { zh: '街灯闪映', source: 'drums', effect: '重鼓击下时画面泛起一瞬街灯暖光' },
  'nebbia.drizzleRide': { zh: '疏雨轻车', source: 'stems', effect: '雨势随人声起伏、车身随底鼓微颠' },
  'nebbia.snowRide': { zh: '风雪夜归', source: 'stems', effect: '飘雪随人声轻舞、车窗随鼓点微颤' },
  'nebbia.aquaBeat': { zh: '水痕随拍', source: 'beats', effect: '车窗凝水与雾痕随节拍滑落' },
  'metaphor.annihilation': { zh: '湮灭硬切', source: 'beats', effect: '融球与半调网点在重拍瞬间硬切重组，冲击感强' },
  'tune.actorBeat': { zh: '律动小人', source: 'beats', effect: '地平线小角色与场景元素随节拍点头互动' },
};

const EFFECT_DEFAULT = { on: true, strength: 1 };

const buildDynamicSchema = (modeInfo) => ({
  tuning: modeInfo?.tuning && typeof modeInfo.tuning === 'object' ? modeInfo.tuning : {},
  beatEffects: Array.isArray(modeInfo?.beatEffects) ? modeInfo.beatEffects : [],
});

const gatesFor = (mode, key) => {
  const raw = PARAM_GATES[mode]?.[key];
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
};

const gateSatisfied = (tuning, gate) => {
  if (!tuning) return true;
  const value = tuning[gate.key];
  if (gate.not !== undefined) return value !== gate.not;
  return value === gate.mustBe;
};

const isInertValue = (param, value) => {
  if (!param) return false;
  const kind = param.type ?? param.kind;
  if (kind === 'boolean') return value === false;
  if (kind === 'number') return value === 0;
  return false;
};

const staticSchemaOf = (mode, filterKeys = null) => {
  const params = MODE_PARAMS[mode]?.params;
  if (!params) return {};
  const schema = {};
  for (const [key, def] of Object.entries(params)) {
    if (filterKeys && !filterKeys.includes(key)) continue;
    if (def.kind === 'boolean') schema[key] = { type: 'boolean', defaultValue: false };
    else if (def.kind === 'select') schema[key] = { type: 'choice', options: def.options ?? [], defaultValue: def.options?.[0] ?? '' };
    else if (def.kind === 'number') schema[key] = { type: 'number', min: def.min, max: def.max, step: null, defaultValue: def.min };
  }
  return schema;
};

const normalizeDynamicValue = (info, value) => {
  if (!info) return undefined;
  const type = info.type ?? info.kind;
  if (type === 'boolean') {
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  }
  if (type === 'choice' || type === 'select') {
    const options = info.options ?? [];
    if (options.includes(value)) return value;
    const asNumber = Number(value);
    return Number.isFinite(asNumber) && options.includes(asNumber) ? asNumber : undefined;
  }
  if (type === 'number') {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return undefined;
    let clamped = Math.min(info.max, Math.max(info.min, numeric));
    if (typeof info.step === 'number' && info.step > 0) {
      const steps = Math.round((clamped - info.min) / info.step);
      clamped = Math.min(info.max, Math.max(info.min, info.min + steps * info.step));
    }
    return Math.round(clamped * 10000) / 10000;
  }
  return undefined;
};

/**
 * Sanitizes raw parameter values against `hostTuningSchema` (or static fallback
 * when `hostTuningSchema` is omitted). Empty `{}` schema (third-party mods) yields `{}`.
 */
const sanitizeParams = (mode, rawParams, hostTuningSchema = undefined) => {
  if (!rawParams || typeof rawParams !== 'object') return {};
  const schema = hostTuningSchema !== undefined ? hostTuningSchema : staticSchemaOf(mode);
  if (!schema || typeof schema !== 'object' || Object.keys(schema).length === 0) return {};
  const clean = {};
  for (const [key, value] of Object.entries(rawParams)) {
    const info = schema[key];
    if (!info) continue;
    const normalized = normalizeDynamicValue(info, value);
    if (normalized !== undefined) clean[key] = normalized;
  }
  for (const [key, value] of Object.entries({ ...clean })) {
    if (isInertValue(schema[key], value)) continue;
    for (const gate of gatesFor(mode, key)) {
      if (Object.prototype.hasOwnProperty.call(clean, gate.key) && !gateSatisfied(clean, gate)) {
        delete clean[key];
        break;
      }
    }
  }
  return clean;
};

const clampStrength = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return undefined;
  return Math.round(Math.min(2, Math.max(0, num)) * 20) / 20;
};

const parseBool = (value) => (value === true || value === 'true' ? true : value === false || value === 'false' ? false : undefined);

/**
 * Sanitizes beat effect patches against the host's `beatEffects` descriptors.
 * Effects declaring non-empty `parts` only emit valid `{ on?, parts }` (no `strength`).
 */
const sanitizeEffects = (mode, rawEffects, hostBeatEffects = []) => {
  // Bridge 2-arg legacy callers `(raw, allowedIds)` seamlessly.
  const isLegacyCall = typeof mode !== 'string' && Array.isArray(rawEffects);
  const raw = isLegacyCall ? mode : rawEffects;
  const list = isLegacyCall ? rawEffects : hostBeatEffects;
  if (!raw || typeof raw !== 'object' || !Array.isArray(list)) return {};

  const clean = {};
  for (const item of list) {
    const info = typeof item === 'string' ? { id: item, parts: [] } : item;
    if (!info?.id) continue;
    const value = raw[info.id];
    if (value === undefined || value === null) continue;
    const entry = typeof value === 'object' ? value : { on: value };
    const on = parseBool(entry.on);
    const declaredParts = Array.isArray(info.parts) ? info.parts : [];

    if (declaredParts.length > 0) {
      const validKeys = new Set(declaredParts.map((part) => part.key));
      const parts = {};
      if (entry.parts && typeof entry.parts === 'object') {
        for (const [partKey, partVal] of Object.entries(entry.parts)) {
          if (!validKeys.has(partKey)) continue;
          const clamped = clampStrength(partVal);
          if (clamped !== undefined) parts[partKey] = clamped;
        }
      }
      if (on === undefined && Object.keys(parts).length === 0) continue;
      clean[info.id] = {
        ...(on !== undefined ? { on } : {}),
        ...(Object.keys(parts).length > 0 ? { parts } : {}),
      };
    } else {
      if (on === undefined) continue;
      const strength = clampStrength(entry.strength);
      clean[info.id] = strength !== undefined ? { on, strength } : { on };
    }
  }
  return clean;
};

/** One-line parameter schema description for LLM prompts, merging dynamic host bounds with static Chinese labels. */
const paramSpecLine = (mode, hostTuningSchema = null) => {
  const schema = hostTuningSchema && !Array.isArray(hostTuningSchema)
    ? hostTuningSchema
    : staticSchemaOf(mode, Array.isArray(hostTuningSchema) ? hostTuningSchema : null);
  if (!schema || Object.keys(schema).length === 0) return '';
  const staticParams = MODE_PARAMS[mode]?.params ?? {};

  return Object.entries(schema)
    .map(([key, info]) => {
      const type = info.type ?? info.kind;
      let text;
      if (type === 'boolean') text = `${key}(true|false)`;
      else if (type === 'choice' || type === 'select') text = `${key}(${(info.options ?? []).join('|')})`;
      else text = `${key}(${info.min}~${info.max})`;
      const gates = gatesFor(mode, key).filter((gate) => gate.key in schema || gate.key in staticParams);
      if (gates.length > 0) {
        text += `[需 ${gates.map((gate) => (gate.not !== undefined ? `${gate.key}≠${gate.not}` : `${gate.key}=${gate.mustBe}`)).join(' 且 ')}]`;
      }
      const effect = EFFECT_GATES[mode]?.[key];
      if (effect) text += `[需效果 ${effect} 开]`;
      const zh = staticParams[key]?.zh ?? '';
      return `${text}${zh}`;
    })
    .join('，');
};

const sourceLabelOf = (source) => {
  if (source === 'drums') return '鼓声';
  if (source === 'stems') return '鼓声与人声';
  return '节拍';
};

/** Prompt lines describing a mode's beat effects (including `parts` sub-sliders when present). */
const effectSpecLines = (mode, hostBeatEffects = []) => {
  const isLegacyArray = Array.isArray(mode);
  const list = isLegacyArray ? mode : (Array.isArray(hostBeatEffects) ? hostBeatEffects : []);
  const lines = list
    .map((item) => {
      if (typeof item === 'string') {
        const known = BEAT_EFFECTS[item];
        if (!known) return isLegacyArray ? null : `- ${item}（跟节拍）`;
        return `- ${item}（${known.zh}，跟${sourceLabelOf(known.source)}）：${known.effect}`;
      }
      if (!item?.id) return null;
      const known = BEAT_EFFECTS[item.id];
      const label = item.label || known?.zh || item.id;
      const source = sourceLabelOf(item.source ?? known?.source);
      const parts = Array.isArray(item.parts) && item.parts.length > 0
        ? ` [分部 parts: ${item.parts.map((p) => `${p.key}(${p.label || p.key} 0~2)`).join(', ')}，只设 parts 不设 strength]`
        : '';
      const desc = known?.effect ? `：${known.effect}` : '';
      return `- ${item.id}（${label}，跟${source}）${parts}${desc}`;
    })
    .filter(Boolean);
  return isLegacyArray ? lines : lines.join('\n');
};
return { MODE_PARAMS, PARAM_GATES, EFFECT_GATES, BEAT_EFFECTS, EFFECT_DEFAULT, buildDynamicSchema, gatesFor, gateSatisfied, isInertValue, sanitizeParams, sanitizeEffects, paramSpecLine, effectSpecLines };
})();

// ---- src/host-adapter.mjs
const __host_adapter = (() => {
// Host adapter for Folium 2.x (backward-compatible with Folium >= 1.8).
// Uses public `folium.visualizer` exclusively, passes dynamic `tuning` and
// `beatEffects` (with `parts`) schemas through, supports Folium 2.1
// `animationIntensity` (with startup main-context deferral), diffs every write
// to preserve rate-limit budget, and records on-demand lazy snapshots with
// rate-limit retry on `restore()`.

const { EFFECT_DEFAULT, gatesFor, gateSatisfied, isInertValue, sanitizeParams, sanitizeEffects } = __params;

const WRITE_GAP_MS = 1100;
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const refusal = (result) => (result?.reason === 'rate-limited' ? '写得太频繁，被 Folia 限流' : `Folia 没有接受（${result?.reason ?? 'unknown'}）`);

/** True when the host implements Folium >= 2.0 or 1.8+ and exposes `folium.visualizer`. */
const isHostSupported = (folium) => {
  const major = Number(folium?.host?.folium?.major ?? 0);
  const minor = Number(folium?.host?.folium?.minor ?? 0);
  return (major >= 2 || (major === 1 && minor >= 8)) && Boolean(folium?.visualizer);
};

const createHostAdapter = (folium) => {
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
return { isHostSupported, createHostAdapter };
})();

// ---- src/store.mjs
const __store = (() => {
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

const MAX_SONGS = 450;
const MAX_MODE_PROFILES = 100;
const MAX_RECENT_MODES = 4;

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const VALID_STRATEGIES = ['balanced', 'builtin', 'mod'];

const clamp01 = (val) => Math.min(1, Math.max(0, Number(val) || 0));
const round2 = (val) => Math.round(clamp01(val) * 100) / 100;

const compactBrief = (brief) => {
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

const compactAudio = (fp) => {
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

const createStore = (storage, log = null) => {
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
return { MAX_SONGS, MAX_MODE_PROFILES, MAX_RECENT_MODES, compactBrief, compactAudio, createStore };
})();

// ---- src/song-context.mjs
const __song_context = (() => {
// Turns a song and its lyric lines into what the brief prompt needs: cleaned
// lines (credits & pure-music placeholders removed), chorus marks, compact text,
// objective structure numbers, and optional real-time/cached audio summary.

const CREDIT_PATTERN = /^\s*(作词|作曲|编曲|词|曲|制作人|监制|出品|发行|混音|母带|录音|和声|和音|配唱|吉他|贝斯|鼓|键盘|弦乐|钢琴|企划|统筹|OP|SP|ISRC|Lyrics?|Lyricist|Composer|Compose[rd]?|Arrange[rd]?|Arrangement|Producer|Produced|Mix(?:ed|ing)?|Master(?:ed|ing)?)\s*(by)?\s*[:：]/i;
const NOTICE_PATTERN = /(未经|著作权|版权所有|享有本翻译作品|TME|QQ音乐|网易云音乐|酷狗)/;
const PURE_MUSIC_FALLBACK = /^\s*(纯音乐[，,\s]*请欣赏|此歌曲为没有填词的纯音乐[，,\s]*请您欣赏|instrumental)\s*$/i;

const MAX_LINES_FULL = 120;
const MAX_CHARS_PER_LINE = 80;

/** Per-song key: `source:id`, or `t:title|artist` when there is no id. */
const songKeyOf = (song) => {
  if (!song) return null;
  if (song.id) return `${song.source ?? 'unknown'}:${song.id}`;
  return `t:${song.title}|${song.artist}`;
};

/** Normalized `title|artist` fingerprint for reconciling `id: null` stage objects with `source:id` tracks. */
const songTitleArtistOf = (song) => {
  if (!song) return '';
  const title = String(song.title ?? '').trim().toLowerCase();
  const artist = String(song.artist ?? '').trim().toLowerCase();
  if (!title && !artist) return '';
  return `${title}|${artist}`;
};

/**
 * True when two `{ key, ta }` descriptors refer to the same track (exact key match,
 * or one side has fallback `t:*` without provider id while sharing normalized `title|artist`).
 */
const isSameTrackIdentity = (a, b) => {
  if (!a || !b) return false;
  if (a.key && b.key && a.key === b.key) return true;
  const aHasId = Boolean(a.key && !String(a.key).startsWith('t:'));
  const bHasId = Boolean(b.key && !String(b.key).startsWith('t:'));
  if (aHasId && bHasId) return false;
  return Boolean(a.ta && b.ta && a.ta === b.ta);
};

const normalizeText = (text) => String(text ?? '').replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase();
const clip = (text) => {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length > MAX_CHARS_PER_LINE ? `${flat.slice(0, MAX_CHARS_PER_LINE)}…` : flat;
};
const clock = (seconds) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const cleanLines = (lines, isPureMusicText = null) => {
  const checkPure = typeof isPureMusicText === 'function'
    ? (t) => Boolean(isPureMusicText(t)) || PURE_MUSIC_FALLBACK.test(t)
    : (t) => PURE_MUSIC_FALLBACK.test(t);
  return (Array.isArray(lines) ? lines : [])
    .filter((line) => {
      const text = String(line?.fullText ?? '').trim();
      return text && !CREDIT_PATTERN.test(text) && !NOTICE_PATTERN.test(text) && !checkPure(text);
    });
};

const markChorus = (lines) => {
  const counts = new Map();
  for (const line of lines) {
    const key = normalizeText(line.fullText);
    if (key.length >= 2) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const repeated = lines.map((line) => (counts.get(normalizeText(line.fullText)) ?? 0) >= 2);
  return lines.map((line, index) => {
    const inRun = repeated[index] && (repeated[index - 1] || repeated[index + 1]);
    return { line, chorus: Boolean(line.isChorus) || inRun, tagged: Boolean(line.isChorus) };
  });
};

const structureOf = (marked, durationSeconds) => {
  const voiced = marked.filter(({ line }) => Number.isFinite(line.endTime) && line.endTime > line.startTime);
  const chars = voiced.reduce((sum, { line }) => sum + normalizeText(line.fullText).length, 0);
  const singing = voiced.reduce((sum, { line }) => sum + (line.endTime - line.startTime), 0);
  const unique = new Set(marked.map(({ line }) => normalizeText(line.fullText))).size;
  return {
    lines: marked.length,
    duration: Math.round(durationSeconds || 0),
    charsPerSecond: singing > 0 ? Math.round((chars / singing) * 10) / 10 : null,
    repetition: marked.length > 0 ? Math.round((1 - unique / marked.length) * 100) / 100 : 0,
    chorusLines: marked.filter((item) => item.chorus).length,
    taggedChorusLines: marked.filter((item) => item.tagged).length,
    translated: marked.some(({ line }) => Boolean(line.translation)),
  };
};

const lyricsText = (marked) => {
  const seen = new Map();
  const rows = [];
  let folded = 0;
  const long = marked.length > MAX_LINES_FULL;
  for (const { line, chorus } of marked) {
    const key = normalizeText(line.fullText);
    const times = (seen.get(key) ?? 0) + 1;
    seen.set(key, times);
    if (long && chorus && times > 2) {
      folded += 1;
      continue;
    }
    let row = `${clock(line.startTime)} ${chorus ? 'C' : 'V'} ${clip(line.fullText)}`;
    if (line.translation) row += ` / ${clip(line.translation)}`;
    rows.push(row);
  }
  if (folded > 0) rows.push(`（另有 ${folded} 行重复副歌已省略）`);
  return rows.join('\n');
};

/** Everything the brief needs, from a song, raw lines, pure-music detector, and optional audio summary. */
const buildSongContext = ({ song, lines, durationSeconds, theme, isPureMusicText = null, isPureMusic = false, audioSummary = '' }) => {
  const forcedPure = isPureMusic === true || isPureMusicText === true;
  const cleaned = forcedPure ? [] : cleanLines(lines, typeof isPureMusicText === 'function' ? isPureMusicText : null);
  const marked = markChorus(cleaned);
  return {
    key: songKeyOf(song),
    title: song?.title ?? '',
    artist: song?.artist ?? '',
    album: song?.album ?? '',
    structure: structureOf(marked, durationSeconds),
    lyrics: marked.length > 0 ? lyricsText(marked) : '',
    theme: theme?.description ? { name: theme.name ?? '', description: String(theme.description).slice(0, 200) } : null,
    audioSummary: audioSummary ? String(audioSummary).trim() : '',
    instrumental: forcedPure || marked.length === 0,
  };
};
return { songKeyOf, songTitleArtistOf, isSameTrackIdentity, cleanLines, markChorus, structureOf, lyricsText, buildSongContext };
})();

// ---- src/profiles.mjs
const __profiles = (() => {
// Builtin mode profiles: all 20 official Folia 0.8.x builtin modes, scored on
// the five visual axes (`motion`, `density`, `warmth`, `space`, `story`), energy
// range, explicit dual-axis guardrail tags (`pace` & `valence`), genre/mood/theme
// fit & avoid tags, concrete imagery keywords, and key tuning hints.

const PROFILE_VERSION = 4;

/** Controlled tag vocabulary shared by Step 1 briefs, mode profiles, and ranker. */
const TAGS = [
  // genre
  '流行', '抒情', '民谣', '摇滚', '说唱', '电子', 'R&B', '爵士', '古风', '动漫', '管弦', '纯音乐',
  // mood
  '温柔', '伤感', '怀旧', '浪漫', '治愈', '激昂', '愤怒', '俏皮', '梦幻', '孤独', '释然', '壮阔', '暗黑',
  // theme
  '叙事', '对唱', '独白', '城市', '夜晚', '夏天', '青春', '时间', '自然', '科幻', '离别', '庆祝',
];

const PROFILES = {
  classic: {
    name: '流光',
    host: '单行大字居中，逐字旋转点亮，整行随呼吸轻浮',
    axes: { motion: 0.4, density: 0.2, warmth: 0.55, space: 0.25, story: 0.4 },
    energy: [0.25, 0.75],
    pace: 'medium',
    valence: 'neutral',
    fit: ['流行', '抒情', '温柔', '治愈', '青春'],
    avoid: ['说唱', '壮阔'],
    knobs: {
      breathingFloatMultiplier: '整行上下浮动的幅度；安静的歌调低，轻快的歌调高',
      enableWordRotation: '逐字点亮时的旋转；关掉更克制',
    },
  },
  cadenza: {
    name: '心象',
    host: '整句拆成单字散落画面，像脑海里浮起的碎片',
    axes: { motion: 0.6, density: 0.55, warmth: 0.5, space: 0.6, story: 0.3 },
    energy: [0.35, 0.9],
    pace: 'medium',
    valence: 'melancholic',
    fit: ['梦幻', '孤独', '电子', '独白', '伤感'],
    avoid: ['叙事', '对唱'],
    knobs: {
      motionAmount: '碎字漂移的幅度',
      glowIntensity: '光晕和光束的强度；情绪外放时调高',
      fontScale: '字号；字少的歌可以放大',
    },
  },
  partita: {
    name: '云阶',
    host: '歌词沿引导线逐块错落下行，像一级级云中阶梯',
    axes: { motion: 0.4, density: 0.5, warmth: 0.5, space: 0.45, story: 0.75 },
    energy: [0.2, 0.65],
    pace: 'medium',
    valence: 'neutral',
    fit: ['民谣', '叙事', '温柔', '怀旧', '释然'],
    avoid: ['说唱', '愤怒', '电子'],
    knobs: {
      staggerMax: '逐块入场的最大错开；越大越舒缓（需不小于 staggerMin）',
      useSemanticLayout: '按语义断句排版；歌词句子长时打开',
      showGuideLines: '显示引导线；想更干净就关掉',
    },
  },
  fume: {
    name: '浮名',
    host: '满屏歌词层层堆叠，镜头追着当前句推移，虚实之间浮沉',
    axes: { motion: 0.5, density: 0.85, warmth: 0.6, space: 0.6, story: 0.65 },
    energy: [0.3, 0.8],
    pace: 'medium',
    valence: 'neutral',
    fit: ['说唱', '怀旧', '伤感', '城市', '夜晚', '独白'],
    avoid: ['纯音乐', '俏皮'],
    knobs: {
      cameraSpeed: '镜头追当前句的速度',
      glowIntensity: '当前句的辉光',
      textHoldRatio: '唱完后文字停留的比例；字多的歌调低以免糊成一片',
      backgroundObjectOpacity: '背景堆叠文字的不透明度；调低更聚焦当前句',
    },
  },
  tilt: {
    name: '倾诉',
    host: '长句自动断行，随机斜体强调，像有人凑近低声说话',
    axes: { motion: 0.45, density: 0.4, warmth: 0.65, space: 0.3, story: 0.7 },
    energy: [0.2, 0.8],
    pace: 'medium',
    valence: 'melancholic',
    fit: ['独白', 'R&B', '说唱', '孤独', '伤感', '夜晚'],
    avoid: ['壮阔', '管弦', '庆祝'],
    knobs: {
      tiltStyleProbability: '每行用倾斜强调样式的概率；情绪越躁动越高',
      splitProbability: '整行裂开的概率；激烈处调高，安静的歌调低',
      colorScheme: '配色方案',
    },
  },
  claddagh: {
    name: '回环',
    host: '歌词沿倾斜圆环轨道循环推进，大小对比拉开纵深',
    axes: { motion: 0.55, density: 0.45, warmth: 0.6, space: 0.75, story: 0.3 },
    energy: [0.3, 0.75],
    pace: 'medium',
    valence: 'neutral',
    fit: ['浪漫', '梦幻', '电子', '时间'],
    avoid: ['说唱', '愤怒'],
    knobs: {
      radiusScale: '圆环大小',
      ellipseTiltDeg: '圆环倾斜角；越大纵深感越强',
      focusScaleRatio: '当前句相对其他句的放大比例',
    },
  },
  monet: {
    name: '莫奈',
    host: '海报式版面：左侧歌词轨、右侧肖像、底部频谱',
    axes: { motion: 0.2, density: 0.5, warmth: 0.6, space: 0.15, story: 0.5 },
    energy: [0.15, 0.6],
    pace: 'static',
    valence: 'neutral',
    fit: ['爵士', '民谣', '怀旧', '温柔', '抒情'],
    avoid: ['电子', '激昂', '科幻'],
    keywords: ['爵士', '酒', '咖啡', '老唱片', '旧照片', '画', '月亮'],
    knobs: {
      fontScale: '歌词字号',
      showAudioVisualization: '底部频谱；纯人声或很安静的歌可以关掉',
      keywordColoringEnabled: '关键词着色',
    },
  },
  pendolo: {
    name: '时计',
    host: '封面嵌进钟表盘，歌词沿弧线随摆锤一格格推过',
    axes: { motion: 0.35, density: 0.35, warmth: 0.45, space: 0.4, story: 0.55 },
    energy: [0.25, 0.65],
    pace: 'medium',
    valence: 'neutral',
    fit: ['时间', '怀旧', '离别', '释然'],
    avoid: ['俏皮', '愤怒'],
    keywords: ['时钟', '钟表', '十年', '时光', '倒数', '等待', '岁月'],
    knobs: {
      tickSnappiness: '摆锤走一格的干脆程度；节奏感强的歌调高',
      showGearDecor: '齿轮装饰的多少',
      enableLineGlow: '当前句发光（齿轮装饰为 none 时无效）',
    },
  },
  cappella: {
    name: '群唱',
    host: '歌词化成聊天气泡左右往返，配头像与表情，像一场对唱',
    axes: { motion: 0.4, density: 0.55, warmth: 0.8, space: 0.15, story: 0.65 },
    energy: [0.3, 0.8],
    pace: 'medium',
    valence: 'upbeat',
    fit: ['对唱', '俏皮', '浪漫'],
    avoid: ['壮阔', '暗黑', '伤感', '管弦', '纯音乐'],
    keywords: ['对话', '聊天', '你问我答', '两人', '求婚'],
    knobs: {
      showEmoMessages: '插入表情包消息；轻松的歌打开，认真的歌关掉',
      avatarSource: '头像来源；cover 用专辑封面',
    },
  },
  diorama: {
    name: '镜台',
    host: '点阵化的文字在 3D 空间里穿行，镜头跟着歌词运镜',
    axes: { motion: 0.75, density: 0.5, warmth: 0.3, space: 0.95, story: 0.4 },
    energy: [0.4, 0.95],
    pace: 'dynamic',
    valence: 'neutral',
    fit: ['电子', '科幻', '梦幻', '壮阔'],
    avoid: ['民谣', '爵士', '古风'],
    keywords: ['宇宙', '星空', '星河', '光年', '太空', '行星', '未来', '数字', '赛博', '机械'],
    knobs: {
      cameraSpeed: '镜头飞行速度',
      motionAmount: '整体运动量',
      audioReactivity: '画面随音乐跳动的程度；鼓点强的歌调高',
      showParticles: '粒子；想更干净就关掉',
    },
  },
  sonnet: {
    name: '商籁',
    host: '短线、边框与镂空巨字轮番铺开，歌词像被排进一页页翻动的诗稿',
    axes: { motion: 0.8, density: 0.7, warmth: 0.5, space: 0.6, story: 0.75 },
    energy: [0.45, 1],
    pace: 'dynamic',
    valence: 'neutral',
    fit: ['摇滚', '动漫', '激昂'],
    avoid: ['纯音乐', '治愈'],
    knobs: {
      cameraIntensity: '镜头推拉的力度；副歌爆发的歌调高（这个模式最吃性能）',
      typographyMotion: '文字本身的运动量',
      mgDensity: '背景动态图形的密度（需 showBackgroundMg=true 且 showOnlyText=false）',
      enableTransitions: '段落间的转场',
    },
  },
  tempera: {
    name: '凝彩',
    host: '成片的色块与细密网点缓缓重组，歌词压过颜色时翻出反色',
    axes: { motion: 0.6, density: 0.65, warmth: 0.75, space: 0.3, story: 0.45 },
    energy: [0.35, 0.9],
    pace: 'medium',
    valence: 'upbeat',
    fit: ['流行', '俏皮', '城市', '夜晚', '青春'],
    avoid: ['暗黑', '孤独', '管弦'],
    knobs: {
      cameraIntensity: '镜头运动力度',
      glyphMotion: '逐字入场的幅度',
      colorMode: '配色：duo 双色、mono 单色、gradient 渐变',
      showBlocks: '色块；关掉后更素',
      depthOfField: '景深：背景和前景虚化的程度，有空间感的歌调高',
      depthPan: '镜头平移的幅度，律动强的歌调高',
      glyphDepth: '歌词按字号分出远近的程度',
    },
  },
  lumiere: {
    name: '绘光',
    host: '体积光穿过烟雾与浮尘，歌词像被光一点点照亮的刻字',
    axes: { motion: 0.45, density: 0.4, warmth: 0.55, space: 0.8, story: 0.5 },
    energy: [0.3, 0.9],
    pace: 'medium',
    valence: 'neutral',
    fit: ['壮阔', '管弦', '抒情', '释然', '治愈', '古风'],
    avoid: ['俏皮', '说唱'],
    keywords: ['光束', '微光', '烟雨', '雾', '尘埃', '神', '信仰', '黎明', '曙光', '天空'],
    knobs: {
      lightIntensity: '光的强度',
      fogDensity: '烟雾浓度；神秘、沉重的歌调高',
      audioResponse: '随音乐变亮的程度',
      decay: '唱完的字崩解的强度；激烈处调高',
    },
  },
  hanabi: {
    name: '花火',
    host: '花火烟花歌词 PV 可视化',
    axes: { motion: 0.7, density: 0.5, warmth: 0.8, space: 0.7, story: 0.4 },
    energy: [0.4, 0.95],
    pace: 'dynamic',
    valence: 'upbeat',
    fit: ['夏天', '庆祝'],
    avoid: ['暗黑', '愤怒', '孤独'],
    keywords: ['烟花', '烟火', '花火', '夏夜', '夏祭', '祭典', '流星'],
    knobs: {},
  },
  machi: {
    name: '町景',
    host: '微缩立体街景与移轴镜头推拉对焦，霓虹灯牌与雨夜街道交错',
    axes: { motion: 0.55, density: 0.6, warmth: 0.65, space: 0.85, story: 0.7 },
    energy: [0.25, 0.85],
    pace: 'medium',
    valence: 'neutral',
    fit: ['城市', '夜晚', '流行', '怀旧', '动漫', 'R&B'],
    avoid: ['古风', '管弦'],
    keywords: ['街口', '路灯', '霓虹', '便利店', '电车', '晚风', '东京', '巷子'],
    knobs: {
      cameraIntensity: '移轴镜头推拉对焦的力度',
      depthOfField: '微缩模型景深虚化强度',
      themeColorMix: '街景灯光吸收专辑主题色的比例',
    },
  },
  nebbia: {
    name: '雾笺',
    host: '在起雾的车窗玻璃上手写歌词，雨滴滑落、白雾慢慢吞没旧字迹',
    axes: { motion: 0.22, density: 0.3, warmth: 0.55, space: 0.35, story: 0.8 },
    energy: [0.1, 0.55],
    pace: 'static',
    valence: 'melancholic',
    fit: ['伤感', '离别', '抒情', '孤独', '夜晚', '民谣'],
    avoid: ['激昂', '庆祝', '俏皮', '说唱', '电子'],
    keywords: ['车窗', '雨滴', '起雾', '末班车', '玻璃', '雨水', '告别'],
    knobs: {
      fogDensity: '车窗雾气浓度；越浓字迹消隐越深',
      rainAmount: '车窗外雨滴滑落密度',
      themeColorMix: '窗外夜色融入主题色的比例',
    },
  },
  metaphor: {
    name: '隐喻',
    host: '液态融球、粗粝半调网点与胶片颗粒随重拍硬切，先锋实验视觉',
    axes: { motion: 0.85, density: 0.72, warmth: 0.25, space: 0.55, story: 0.35 },
    energy: [0.5, 1],
    pace: 'dynamic',
    valence: 'neutral',
    fit: ['摇滚', '说唱', '电子', '暗黑', '愤怒', '激昂'],
    avoid: ['温柔', '治愈', '民谣', '古风'],
    keywords: ['撕裂', '迷幻', '荒诞', '霓虹', '失控', '反叛', '噪音'],
    knobs: {
      halftone: '半调网点粗糙感',
      grain: '实验影像颗粒强度',
      themeColorMix: '主题色混入比例',
    },
  },
  tune: {
    name: '调谐',
    host: '上方轻快飘过歌词，下方地平线小角色随音乐走动与场景互动',
    axes: { motion: 0.5, density: 0.45, warmth: 0.82, space: 0.35, story: 0.65 },
    energy: [0.3, 0.82],
    pace: 'medium',
    valence: 'upbeat',
    fit: ['俏皮', '治愈', '夏天', '青春', '流行', '动漫'],
    avoid: ['暗黑', '愤怒', '伤感', '离别', '壮阔'],
    keywords: ['散步', '晴天', '微风', '假日', '旅途', '单车', '阳光'],
    knobs: {
      themeColorMix: '天空与地平线吸收主题色的比例',
    },
  },
  miro: {
    name: '米偌',
    host: '温润手写体落在肌理纸面，字迹泛起涟漪波纹，支持静谧雪夜氛围',
    axes: { motion: 0.2, density: 0.28, warmth: 0.7, space: 0.2, story: 0.78 },
    energy: [0.08, 0.55],
    pace: 'static',
    valence: 'melancholic',
    fit: ['抒情', '温柔', '独白', '怀旧', '伤感', '治愈', '纯音乐'],
    avoid: ['说唱', '电子', '激昂', '愤怒'],
    keywords: ['信纸', '手写', '初雪', '雪夜', '日记', '纸页', '冬夜'],
    knobs: {
      snowNight: '开启雪夜飘雪氛围；冬日、思念或安静独白时打开',
      rippleIntensity: '纸面波纹晕开的幅度',
      themeColorMix: '纸墨色调混入主题色的比例',
    },
  },
  still: {
    name: '静止',
    host: '歌词静止在画面中央，不做动画也不渲染背景，最省资源',
    axes: { motion: 0, density: 0.1, warmth: 0.5, space: 0.05, story: 0.2 },
    energy: [0, 0.2],
    pace: 'static',
    valence: 'neutral',
    fit: [],
    avoid: [],
    knobs: {},
    penalty: 0.25,
  },
};
return { PROFILE_VERSION, TAGS, PROFILES };
})();

// ---- src/prompts.mjs
const __prompts = (() => {
// Two-step prompt builders & response sanitizers.
// Fixed system prompts come first to maximize provider-side prompt cache hits.
// Step 1 produces a dual-axis song brief (`pace` + `valence`); Step 2 is fully
// decoupled from static `PROFILES` (works for all 20 builtin modes + any third-party
// mod) and emits primary `mode` + backup `altMode`/`altParams` + `animationIntensity`
// in one call with strict hallucination guards.

const { TAGS, PROFILES } = __profiles;
const { paramSpecLine, effectSpecLines } = __params;

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const VALID_INTENSITIES = ['calm', 'normal', 'chaotic'];
const VALID_TAGS = new Set(TAGS);

const clamp01 = (val, fallback = 0.5) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(Math.min(1, Math.max(0, num)) * 100) / 100 : fallback;
};

// ---------------------------------------------------------------- step 1: brief

const BRIEF_SYSTEM = [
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

const buildBriefUser = (context, audioSummary = '') => {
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

const buildBriefMessages = (songCtx, audioSummary = '') => [
  { role: 'system', content: BRIEF_SYSTEM },
  { role: 'user', content: buildBriefUser(songCtx, audioSummary) },
];

const parseBrief = (raw) => {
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

const DECIDE_SYSTEM = [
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

const buildDecideUser = ({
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

const buildDecideMessages = (brief, candidates, allOthers = [], opts = {}) => [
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

const parseDecision = (raw, validModeSet = null) => {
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

const TUNE_SYSTEM = [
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

const buildTuneUser = ({ brief, title = '', artist = '', mode, modeInfo = null, profile = null, effects = [], userHint = '', audioSummary = '' }) => {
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

const buildManualTuneMessages = (brief, modeInfo, profile, opts = {}) => [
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
return { BRIEF_SYSTEM, buildBriefUser, buildBriefMessages, parseBrief, DECIDE_SYSTEM, buildDecideUser, buildDecideMessages, parseDecision, TUNE_SYSTEM, buildTuneUser, buildManualTuneMessages };
})();

// ---- src/ranker.mjs
const __ranker = (() => {
// Local dual-axis guardrail & scoring engine (zero AI calls).
// Filters candidates through pace (energy) × valence (mood) hard guardrails with
// a safe two-step relaxation fallback (`strict` -> `valence` -> `both`) when user
// bans exhaust the pool, then scores survivors on 5-axis closeness, tags, imagery
// keywords, energy range, 4-slot recent cooldown penalties, taste bias, and
// Casting Room preferences.

const { PROFILES } = __profiles;

const AXIS_WEIGHTS = { motion: 1.2, density: 0.6, warmth: 0.6, space: 0.8, story: 0.4 };
const TAG_FIT = 0.06;
const TAG_AVOID = 0.1;
const TAG_CAP = 0.18;
const KEYWORD_HIT = 0.06;
const KEYWORD_CAP = 0.12;
const DECISIVE_GAP = 0.08;
const DECISIVE_CONFIDENCE = 0.7;

const COOLDOWN_PENALTIES = [0.45, 0.22, 0.1, 0.04];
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
const inferSongAxes = (brief, audioFp = null) => {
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
const pickTopCandidates = (ranked, recentModes = [], limit = 4) => {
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

const rankModes = (brief, availableModes = [], options = {}) => {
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
return { COOLDOWN_PENALTIES, inferSongAxes, pickTopCandidates, rankModes };
})();

// ---- src/mode-catalog.mjs
const __mode_catalog = (() => {
// Four-layer mode catalog covering all 20 builtin modes and arbitrary installed
// third-party community visualizer mods:
//   Layer 1 (`custom`)  : User Casting Room override (note / manual pace / valence)
//   Layer 2 (`builtin` / `curated`) : Official PROFILES + hand-crafted MOD_MODE_PROFILES
//   Layer 3 (`ai`)      : LLM auto-recognized third-party profile cache (invalidated on label change)
//   Layer 4 (`unknown`) : Conservative neutral skeleton (0.5 axes, medium/neutral, -0.12 penalty)

const { PROFILES, TAGS } = __profiles;

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const AXES = ['motion', 'density', 'warmth', 'space', 'story'];
const UNKNOWN_PENALTY = 0.12;

const clamp01 = (v, fallback = 0.5) => {
  const num = Number(v);
  return Number.isFinite(num) ? Math.round(Math.min(1, Math.max(0, num)) * 100) / 100 : fallback;
};

const extractModId = (modeId) => /^mod:([^:]+):/.exec(String(modeId ?? ''))?.[1] ?? null;

/** Hand-crafted profiles for 17 popular Folia community lyric visualizer mods. */
const MOD_MODE_PROFILES = {
  'mod:huajian:stage': {
    name: '花笺',
    host: '单曲 1~2 个专精高质感场景：书页手稿、宣纸墨韵与电影级自然光影交织，克制隽永',
    axes: { motion: 0.35, density: 0.42, warmth: 0.78, space: 0.55, story: 0.88 },
    energy: [0.15, 0.72],
    pace: 'medium',
    valence: 'neutral',
    fit: ['古风', '抒情', '民谣', '叙事', '温柔', '怀旧'],
    avoid: ['说唱', '电子', '愤怒'],
    keywords: ['花笺', '诗', '书信', '江湖', '月光', '烟雨', '落花', '故人'],
  },
  'mod:cinerama:stage': {
    name: '巨幕',
    host: '宽银幕电影画幅配胶片暗角与字幕呼吸转场，故事与史诗大片感强烈',
    axes: { motion: 0.5, density: 0.38, warmth: 0.55, space: 0.82, story: 0.85 },
    energy: [0.25, 0.9],
    pace: 'medium',
    valence: 'neutral',
    fit: ['壮阔', '管弦', '叙事', '抒情', '怀旧'],
    avoid: ['俏皮'],
    keywords: ['电影', '银幕', '终章', '序幕', '远方', '宿命'],
  },
  'mod:vinyl-disc:stage': {
    name: '黑胶唱片',
    host: '旋转黑胶唱盘与唱针质感，歌词在温暖复古版面旁缓缓推进',
    axes: { motion: 0.25, density: 0.45, warmth: 0.82, space: 0.25, story: 0.55 },
    energy: [0.12, 0.65],
    pace: 'static',
    valence: 'neutral',
    fit: ['爵士', '怀旧', 'R&B', '民谣', '温柔', '夜晚'],
    avoid: ['激昂', '科幻', '动漫'],
    keywords: ['唱片', '黑胶', '留声机', '老歌', '爵士', '微醺'],
  },
  'mod:wave-light:stage': {
    name: '动感波光',
    host: '流体光波与音频能量共振翻涌，歌词随律动发光跃动',
    axes: { motion: 0.78, density: 0.55, warmth: 0.5, space: 0.7, story: 0.35 },
    energy: [0.45, 0.98],
    pace: 'dynamic',
    valence: 'upbeat',
    fit: ['电子', '流行', '激昂', '夏天', '庆祝'],
    avoid: ['孤独', '离别', '民谣'],
    keywords: ['浪潮', '霓虹', '律动', '电音', '派对'],
  },
  'mod:sweet-lyrics:stage': {
    name: '甜心歌词',
    host: '轻盈糖果色调与灵动弹跳字卡，洋溢恋爱甜度与少女元气',
    axes: { motion: 0.58, density: 0.52, warmth: 0.9, space: 0.25, story: 0.5 },
    energy: [0.3, 0.85],
    pace: 'medium',
    valence: 'upbeat',
    fit: ['俏皮', '浪漫', '青春', '流行', '对唱', '治愈'],
    avoid: ['暗黑', '伤感', '愤怒', '壮阔', '离别'],
    keywords: ['心动', '喜欢', '甜', '草莓', '气泡', '初恋'],
  },
  'mod:visualizer52hz:rings': {
    name: '52Hz',
    host: '深海声呐同心圆环随音频脉动扩散，孤寂空灵而克制',
    axes: { motion: 0.38, density: 0.32, warmth: 0.3, space: 0.78, story: 0.45 },
    energy: [0.15, 0.7],
    pace: 'medium',
    valence: 'melancholic',
    fit: ['孤独', '梦幻', '电子', '纯音乐', '夜晚', '伤感'],
    avoid: ['俏皮', '庆祝', '对唱'],
    keywords: ['深海', '鲸', '52Hz', '海底', '回声', '频率'],
  },
  'mod:miside-drop:stage': {
    name: '米塔掉落',
    host: '次元立体字块按节拍重力坠落碰撞，二次元节奏感鲜明',
    axes: { motion: 0.8, density: 0.65, warmth: 0.6, space: 0.55, story: 0.4 },
    energy: [0.45, 0.95],
    pace: 'dynamic',
    valence: 'upbeat',
    fit: ['动漫', '电子', '俏皮', '流行', '说唱'],
    avoid: ['管弦', '古风', '离别', '伤感'],
    keywords: ['游戏', '像素', '次元', '节拍'],
  },
  'mod:stardrift:stage': {
    name: '星轨漂流',
    host: '漫天星尘与深空星轨缓慢旋移，歌词悬浮于浩瀚夜空',
    axes: { motion: 0.45, density: 0.42, warmth: 0.4, space: 0.92, story: 0.5 },
    energy: [0.2, 0.8],
    pace: 'medium',
    valence: 'neutral',
    fit: ['梦幻', '科幻', '浪漫', '夜晚', '壮阔', '纯音乐'],
    avoid: ['说唱', '愤怒'],
    keywords: ['星辰', '银河', '星轨', '夜空', '流星', '宇宙'],
  },
  'mod:kotonoha:stage': {
    name: '言叶',
    host: '日式庭院雨丝与翠绿光斑轻摇，细明体歌词安静浮现如散文诗',
    axes: { motion: 0.24, density: 0.35, warmth: 0.68, space: 0.4, story: 0.82 },
    energy: [0.1, 0.6],
    pace: 'static',
    valence: 'melancholic',
    fit: ['治愈', '抒情', '动漫', '自然', '伤感', '温柔'],
    avoid: ['摇滚', '说唱', '激昂', '愤怒'],
    keywords: ['梅雨', '庭院', '叶', '雨声', '蝉鸣', '思念'],
  },
  'mod:letterpress:stage': {
    name: '活字印书',
    host: '复古铅字排版与纸张压痕肌理，像翻阅一册精装文学诗集',
    axes: { motion: 0.22, density: 0.55, warmth: 0.72, space: 0.18, story: 0.85 },
    energy: [0.1, 0.58],
    pace: 'static',
    valence: 'neutral',
    fit: ['民谣', '叙事', '怀旧', '独白', '文学', '温柔'].filter((t) => TAGS.includes(t)),
    avoid: ['电子', '激昂', '科幻', '庆祝'],
    keywords: ['书页', '铅字', '诗集', '章节', '往事'],
  },
  'mod:moonfall:stage': {
    name: '月落',
    host: '清冷月华倾泻水面泛起幽微银波，氛围孤清静谧',
    axes: { motion: 0.25, density: 0.3, warmth: 0.42, space: 0.68, story: 0.65 },
    energy: [0.1, 0.58],
    pace: 'static',
    valence: 'melancholic',
    fit: ['古风', '孤独', '夜晚', '伤感', '离别', '纯音乐'],
    avoid: ['俏皮', '庆祝', '说唱', '激昂'],
    keywords: ['明月', '月光', '霜', '寒夜', '孤影'],
  },
  'mod:sandglint:stage': {
    name: '流沙微光',
    host: '细碎金沙随风轻扬闪烁，时光流逝感柔和细腻',
    axes: { motion: 0.42, density: 0.45, warmth: 0.7, space: 0.55, story: 0.6 },
    energy: [0.2, 0.72],
    pace: 'medium',
    valence: 'neutral',
    fit: ['时间', '怀旧', '抒情', '释然', '温柔'],
    avoid: ['愤怒', '俏皮'],
    keywords: ['流沙', '沙漏', '岁月', '尘埃', '余晖'],
  },
  'mod:huayu:stage': {
    name: '花语',
    host: '柔美花瓣随微风飘落舞台，温婉浪漫且富有季节气息',
    axes: { motion: 0.38, density: 0.45, warmth: 0.85, space: 0.45, story: 0.65 },
    energy: [0.18, 0.7],
    pace: 'medium',
    valence: 'neutral',
    fit: ['浪漫', '温柔', '古风', '治愈', '抒情', '青春'],
    avoid: ['暗黑', '愤怒', '科幻', '说唱'],
    keywords: ['花瓣', '樱花', '春风', '花开', '芬芳'],
  },
  'mod:visualizer-kinetic:stage': {
    name: '动能排版',
    host: '大字号动态海报级 Kinetic Typography，字群高速冲撞翻转卡点',
    axes: { motion: 0.88, density: 0.72, warmth: 0.45, space: 0.5, story: 0.55 },
    energy: [0.55, 1],
    pace: 'dynamic',
    valence: 'neutral',
    fit: ['说唱', '摇滚', '电子', '激昂', '愤怒', '城市'],
    avoid: ['纯音乐', '治愈', '温柔', '民谣'],
    keywords: ['街头', '爆发', '节奏', '宣言'],
  },
  'mod:visualizer-motionlab:stage': {
    name: '动效工坊',
    host: '多维几何切片与现代 MG 曲线流畅衔接，节奏明快富有设计感',
    axes: { motion: 0.76, density: 0.62, warmth: 0.52, space: 0.65, story: 0.5 },
    energy: [0.45, 0.95],
    pace: 'dynamic',
    valence: 'upbeat',
    fit: ['流行', '电子', '动漫', '青春', '激昂'],
    avoid: ['孤独', '古风', '离别'],
    keywords: ['霓虹', '都市', '跃动'],
  },
  'mod:dopamine:stage': {
    name: '多巴胺',
    host: '高饱和撞色贴纸与欢快节拍蹦跳，满屏快乐多巴胺气息',
    axes: { motion: 0.75, density: 0.68, warmth: 0.88, space: 0.3, story: 0.4 },
    energy: [0.45, 0.98],
    pace: 'dynamic',
    valence: 'upbeat',
    fit: ['俏皮', '庆祝', '夏天', '青春', '流行'],
    avoid: ['伤感', '暗黑', '孤独', '离别', '管弦'],
    keywords: ['派对', '快乐', '汽水', '彩色', '狂欢'],
  },
  'mod:aftertide:stage': {
    name: '余潮',
    host: '海岸潮汐轻拍沙滩留白，水光呼吸般退去，宁静释然',
    axes: { motion: 0.3, density: 0.32, warmth: 0.6, space: 0.62, story: 0.65 },
    energy: [0.15, 0.65],
    pace: 'static',
    valence: 'neutral',
    fit: ['自然', '释然', '治愈', '抒情', '夏天'],
    avoid: ['愤怒', '说唱', '暗黑'],
    keywords: ['海浪', '潮汐', '海岸', '海风', '日落'],
  },
};

const CURATED_BY_MOD_ID = (() => {
  const map = new Map();
  for (const [modeId, profile] of Object.entries(MOD_MODE_PROFILES)) {
    const modId = extractModId(modeId);
    if (modId && !map.has(modId)) map.set(modId, profile);
  }
  return map;
})();

const DESCRIBE_MODS_SYSTEM = [
  '你是歌词舞台视觉分析师。用户安装了一批第三方歌词动画模组，请根据每个模式的 id、显示名称、所属模组名以及可调选项名，推断它的视觉风格画像。',
  `fit 和 avoid 中的标签只能从以下词表里挑选（每项 0~5 个）：${TAGS.join('、')}`,
  'pace 只能是 "static"（静态低频，如信纸/海报/雨窗）、"medium"（中速叙事）、"dynamic"（高频强动感，如快切/粒子穿梭/蹦迪）。',
  'valence 只能是 "melancholic"（忧郁克制/冷寂）、"neutral"（中性百搭）、"upbeat"（欢快甜美/派对庆典）。',
  '只输出一个 JSON 对象，不要任何解释文字：',
  '{ "profiles": { "模式id": { "host": "不超过 40 字画面描述", "axes": { "motion": 0~1, "density": 0~1, "warmth": 0~1, "space": 0~1, "story": 0~1 }, "energy": [下限0~1, 上限0~1], "pace": "static|medium|dynamic", "valence": "melancholic|neutral|upbeat", "fit": ["标签"], "avoid": ["标签"], "keywords": ["0~5个具象词"] } } }',
].join('\n');

const createModeCatalog = (store = null) => {
  let aiProfiles = {};
  let casting = { strategy: 'balanced', prefs: {} };
  let liveList = [];
  const liveMap = new Map();

  const init = async () => {
    if (store?.getModeProfiles) aiProfiles = (await store.getModeProfiles()) ?? {};
    if (store?.getCasting) casting = (await store.getCasting()) ?? { strategy: 'balanced', prefs: {} };
  };

  const setCasting = (next) => {
    casting = {
      strategy: next?.strategy ?? 'balanced',
      prefs: next?.prefs && typeof next.prefs === 'object' ? { ...next.prefs } : {},
    };
  };

  const syncLiveModes = (modes = []) => {
    liveList = Array.isArray(modes) ? [...modes] : [];
    liveMap.clear();
    for (const mode of liveList) {
      if (mode?.id) liveMap.set(mode.id, mode);
    }
  };

  const resolveIdAndLive = (modeOrId) => {
    if (typeof modeOrId === 'string') return { id: modeOrId, live: liveMap.get(modeOrId) ?? null };
    const id = modeOrId?.id ?? '';
    return { id, live: modeOrId ?? liveMap.get(id) ?? null };
  };

  const isModMode = (modeOrId) => {
    const { id, live } = resolveIdAndLive(modeOrId);
    if (live?.kind) return live.kind === 'mod';
    return !PROFILES[id] && String(id).startsWith('mod:');
  };

  const curatedOf = (id) => {
    if (MOD_MODE_PROFILES[id]) return MOD_MODE_PROFILES[id];
    const modId = extractModId(id);
    return modId ? (CURATED_BY_MOD_ID.get(modId) ?? null) : null;
  };

  const validAiOf = (id, liveLabel) => {
    const cached = aiProfiles[id];
    if (!cached || typeof cached !== 'object') return null;
    if (liveLabel && cached.label && cached.label !== liveLabel) return null;
    return cached;
  };

  const baseProfileOf = (modeOrId) => {
    const { id, live } = resolveIdAndLive(modeOrId);
    const liveLabel = live?.label || '';

    if (PROFILES[id]) {
      return {
        ...PROFILES[id],
        id,
        name: PROFILES[id].name || liveLabel || id,
        source: 'builtin',
      };
    }

    const curated = curatedOf(id);
    if (curated) {
      return {
        ...curated,
        id,
        name: liveLabel && !MOD_MODE_PROFILES[id] ? liveLabel : (curated.name || liveLabel || id),
        knobs: curated.knobs ?? {},
        source: 'curated',
      };
    }

    const ai = validAiOf(id, liveLabel);
    if (ai) {
      return {
        id,
        name: liveLabel || ai.name || ai.label || id,
        host: ai.host || `${liveLabel || id}（AI 已识别第三方模组）`,
        axes: { motion: 0.5, density: 0.5, warmth: 0.5, space: 0.5, story: 0.5, ...(ai.axes ?? {}) },
        energy: Array.isArray(ai.energy) && ai.energy.length === 2 ? ai.energy : [0.25, 0.8],
        pace: VALID_PACES.includes(ai.pace) ? ai.pace : 'medium',
        valence: VALID_VALENCES.includes(ai.valence) ? ai.valence : 'neutral',
        fit: Array.isArray(ai.fit) ? ai.fit : [],
        avoid: Array.isArray(ai.avoid) ? ai.avoid : [],
        keywords: Array.isArray(ai.keywords) ? ai.keywords : [],
        knobs: {},
        source: 'ai',
      };
    }

    const display = liveLabel || id;
    return {
      id,
      name: display,
      host: `${display}（第三方歌词动画模组，待进一步认识）`,
      axes: { motion: 0.5, density: 0.5, warmth: 0.5, space: 0.5, story: 0.5 },
      energy: [0.25, 0.8],
      pace: 'medium',
      valence: 'neutral',
      fit: [],
      avoid: [],
      keywords: [],
      knobs: {},
      penalty: UNKNOWN_PENALTY,
      source: 'unknown',
    };
  };

  const profileOf = (modeOrId) => {
    const base = baseProfileOf(modeOrId);
    const pref = casting?.prefs?.[base.id];
    const note = typeof pref?.note === 'string' ? pref.note.trim().slice(0, 80) : '';
    const customPace = VALID_PACES.includes(pref?.pace) ? pref.pace : null;
    const customValence = VALID_VALENCES.includes(pref?.valence) ? pref.valence : null;

    if (!note && !customPace && !customValence) return base;

    const noteTags = note ? TAGS.filter((tag) => note.includes(tag) && !base.fit.includes(tag)) : [];
    return {
      ...base,
      pace: customPace ?? base.pace,
      valence: customValence ?? base.valence,
      host: note ? `${base.host}（用户提示：${note}）` : base.host,
      fit: noteTags.length > 0 ? [...base.fit, ...noteTags] : base.fit,
      userNote: note,
      penalty: base.source === 'unknown' ? 0 : (base.penalty ?? 0),
      baseSource: base.source,
      source: 'custom',
    };
  };

  const labelOf = (modeOrId) => {
    const { id, live } = resolveIdAndLive(modeOrId);
    if (PROFILES[id]?.name) return PROFILES[id].name;
    if (live?.label && live.label !== id) return live.label;
    return curatedOf(id)?.name || aiProfiles[id]?.label || live?.label || id;
  };

  const sourceOf = (modeOrId) => profileOf(modeOrId).source;

  const listUnprofiledModes = (modes = null) => {
    const list = Array.isArray(modes) ? modes : liveList;
    return list.filter((mode) => {
      if (!mode?.id || PROFILES[mode.id] || curatedOf(mode.id)) return false;
      return !validAiOf(mode.id, mode.label);
    });
  };

  const buildDescribePrompt = (modes = []) => {
    const items = modes.map((mode) => ({
      id: mode.id,
      label: mode.label || mode.id,
      modId: extractModId(mode.id) || mode.id,
      tuningKeys: Object.keys(mode.tuning ?? {}),
    }));
    return {
      system: DESCRIBE_MODS_SYSTEM,
      user: `请为以下 ${items.length} 个歌词动画模组生成视觉画像：\n${JSON.stringify(items, null, 2)}`,
    };
  };

  const parseDescribeResponse = (rawJson, targetModes = null) => {
    const container = rawJson?.profiles && typeof rawJson.profiles === 'object' ? rawJson.profiles : rawJson;
    if (!container || typeof container !== 'object' || Array.isArray(container)) return {};

    const allowedMap = new Map();
    const candidates = Array.isArray(targetModes) ? targetModes : liveList;
    for (const mode of candidates) {
      if (mode?.id) allowedMap.set(mode.id, mode);
    }

    const validTags = new Set(TAGS);
    const out = {};
    for (const [id, raw] of Object.entries(container)) {
      if (allowedMap.size > 0 && !allowedMap.has(id)) continue;
      if (!raw || typeof raw !== 'object') continue;
      const target = allowedMap.get(id) ?? liveMap.get(id);
      const axes = {};
      for (const axis of AXES) axes[axis] = clamp01(raw.axes?.[axis], 0.5);
      const e0 = clamp01(Array.isArray(raw.energy) ? raw.energy[0] : 0.25, 0.25);
      const e1 = clamp01(Array.isArray(raw.energy) ? raw.energy[1] : 0.8, 0.8);
      const energy = e0 <= e1 ? [e0, e1] : [e1, e0];
      out[id] = {
        label: target?.label || String(raw.label ?? id),
        host: String(raw.host ?? `${target?.label || id}（AI 识别模组）`).slice(0, 80),
        axes,
        energy,
        pace: VALID_PACES.includes(raw.pace) ? raw.pace : 'medium',
        valence: VALID_VALENCES.includes(raw.valence) ? raw.valence : 'neutral',
        fit: (Array.isArray(raw.fit) ? raw.fit : []).filter((t) => validTags.has(t)).slice(0, 6),
        avoid: (Array.isArray(raw.avoid) ? raw.avoid : []).filter((t) => validTags.has(t)).slice(0, 6),
        keywords: (Array.isArray(raw.keywords) ? raw.keywords : []).map((w) => String(w).trim()).filter(Boolean).slice(0, 6),
        at: Date.now(),
      };
    }
    return out;
  };

  const saveGeneratedProfiles = async (parsedProfiles) => {
    aiProfiles = { ...aiProfiles, ...(parsedProfiles ?? {}) };
    if (store?.saveModeProfiles) aiProfiles = await store.saveModeProfiles(aiProfiles);
    return aiProfiles;
  };

  const clearGeneratedProfiles = async () => {
    aiProfiles = {};
    if (store?.saveModeProfiles) await store.saveModeProfiles({});
  };

  return {
    init,
    syncLiveModes,
    setCasting,
    getCasting: () => casting,
    profileOf,
    baseProfileOf,
    labelOf,
    sourceOf,
    isModMode,
    listModes: () => [...liveList],
    listUnprofiledModes,
    buildDescribePrompt,
    parseDescribeResponse,
    saveGeneratedProfiles,
    clearGeneratedProfiles,
  };
};
return { extractModId, MOD_MODE_PROFILES, DESCRIBE_MODS_SYSTEM, createModeCatalog };
})();

// ---- src/audio-probe.mjs
const __audio_probe = (() => {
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

const { songKeyOf, songTitleArtistOf } = __song_context;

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
const summarizeAudioFingerprint = (fp) => {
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
const readHostAnalysis = async (folium, song) => {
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
const detectContradiction = (briefOrPace, audioFp) => {
  const pace = typeof briefOrPace === 'string' ? briefOrPace : briefOrPace?.pace;
  const ph = audioFp?.ph ?? (audioFp?.paceHint === 'dynamic' ? 'd' : (audioFp?.paceHint === 'static' ? 's' : null));
  if (!pace || !ph) return false;
  if (pace === 'static' && ph === 'd') return true;
  if (pace === 'dynamic' && ph === 's') return true;
  return false;
};

const createAudioProbe = ({ enabled = () => true, onFingerprintReady = null, onCollectingStart = null } = {}) => {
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
return { summarizeAudioFingerprint, readHostAnalysis, detectContradiction, createAudioProbe };
})();

// ---- src/taste.mjs
const __taste = (() => {
// M5 taste learning: what the user told us about the AI's picks, and how it
// feeds back into the next ones. Pure functions over a small stored list.
//
// Signals, strongest first:
//   switch  the user changed the mode by hand (and kept it): `from` was wrong, `to` right
//   down    👎 on the pick: `from` was wrong
//   up      👍 on the pick: `to` was right
//   redo    "重新挑选" without saying why: a weak no to `from`
//
// Each item keeps the song's brief in short, so a later song can be compared
// with it: feedback on similar songs counts fully, on unlike songs only a little.

const TASTE_VERSION = 1;
const TASTE_MAX = 30;

const WEIGHTS = { switch: 1, down: 1, up: 0.5, redo: 0.4 };
const BIAS_PER_POINT = 0.05; // ranking points per unit of feedback on a very similar song
const BIAS_FLOOR = 0.3; // share of that kept for unlike songs
const BIAS_MIN = -0.15;
const BIAS_MAX = 0.12;
const SUMMARY_MIN = 1.5; // a single change is a song's taste, not the user's
const EXAMPLE_MIN_SIM = 0.5;

const emptyTaste = () => ({ v: TASTE_VERSION, items: [] });

const normalizeTaste = (stored) => (
  stored && stored.v === TASTE_VERSION && Array.isArray(stored.items) ? stored : emptyTaste()
);

const AXES = ['motion', 'density', 'warmth', 'space', 'story'];
const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));

/** What of a brief a taste item keeps. */
const briefPrint = (brief) => ({
  s: String(brief?.summary ?? '').slice(0, 24),
  g: (brief?.tags ?? []).slice(0, 4),
  v: AXES.map((axis) => Math.round(clamp01(brief?.visual?.[axis] ?? 0.5) * 100) / 100),
  e: Math.round(clamp01(brief?.energy?.overall ?? 0.5) * 100) / 100,
});

/** 0..1: how alike two songs are, by the visual axes, energy and shared tags. */
const similarity = (a, b) => {
  if (!a?.v || !b?.v) return 0;
  let sum = 0;
  for (let i = 0; i < AXES.length; i += 1) sum += (a.v[i] - b.v[i]) ** 2;
  sum += (a.e - b.e) ** 2;
  const distance = Math.sqrt(sum / (AXES.length + 1)); // 0..1
  const tagsA = new Set(a.g ?? []);
  const tagsB = new Set(b.g ?? []);
  const union = new Set([...tagsA, ...tagsB]).size;
  const shared = [...tagsA].filter((tag) => tagsB.has(tag)).length;
  const jaccard = union > 0 ? shared / union : 0;
  return Math.max(0, Math.min(1, (1 - distance * 2.5) * 0.7 + jaccard * 0.3));
};

/** A new list with `item` added: one verdict per song (the latest), the newest TASTE_MAX kept. */
const addFeedback = (taste, item) => {
  const items = normalizeTaste(taste).items.filter((old) => old.k !== item.k);
  items.push({ ...item, at: item.at ?? Date.now() });
  return { v: TASTE_VERSION, items: items.slice(-TASTE_MAX) };
};

/* +weight to the mode the user wanted, -weight to the one they did not. */
const credits = (item) => {
  const weight = WEIGHTS[item.kind] ?? 0;
  const out = [];
  if (item.to) out.push([item.to, weight]);
  if (item.from && item.from !== item.to) out.push([item.from, -weight]);
  return out;
};

/** mode -> net feedback over every item, e.g. { partita: 2, tilt: -1.4 }. */
const modeScores = (taste) => {
  const scores = {};
  for (const item of normalizeTaste(taste).items) {
    for (const [mode, value] of credits(item)) scores[mode] = (scores[mode] ?? 0) + value;
  }
  return scores;
};

/** mode -> ranking adjustment for the song described by `print`. */
const tasteBias = (taste, print) => {
  const bias = {};
  for (const item of normalizeTaste(taste).items) {
    const reach = BIAS_FLOOR + (1 - BIAS_FLOOR) * similarity(item, print);
    for (const [mode, value] of credits(item)) bias[mode] = (bias[mode] ?? 0) + value * reach * BIAS_PER_POINT;
  }
  for (const mode of Object.keys(bias)) {
    bias[mode] = Math.round(Math.min(BIAS_MAX, Math.max(BIAS_MIN, bias[mode])) * 1000) / 1000;
  }
  return bias;
};

/** The most similar feedback on other songs, best first. */
const similarExamples = (taste, print, exceptKey, count = 4) => normalizeTaste(taste).items
  .filter((item) => item.k !== exceptKey)
  .map((item) => ({ item, sim: similarity(item, print) }))
  .filter(({ sim }) => sim >= EXAMPLE_MIN_SIM)
  .sort((a, b) => b.sim - a.sim)
  .slice(0, count)
  .map(({ item }) => item);

/** Modes the user keeps choosing or turning down, for one line of the prompt and the panel. */
const tasteSummary = (taste) => {
  const scores = Object.entries(modeScores(taste));
  return {
    liked: scores.filter(([, value]) => value >= SUMMARY_MIN).sort((a, b) => b[1] - a[1]).map(([mode, value]) => ({ mode, value })),
    disliked: scores.filter(([, value]) => value <= -SUMMARY_MIN).sort((a, b) => a[1] - b[1]).map(([mode, value]) => ({ mode, value })),
  };
};

/** How an item reads in the prompt and the panel. */
const describeItem = (item, nameOf = (mode) => mode) => {
  const song = item.t ? `《${item.t}》` : `一首歌`;
  const about = [item.s, (item.g ?? []).join('、')].filter(Boolean).join('，');
  const head = about ? `${song}（${about}）` : song;
  if (item.kind === 'switch') {
    return item.from ? `${head}：AI 选了 ${nameOf(item.from)}，用户改成 ${nameOf(item.to)}` : `${head}：用户自己选了 ${nameOf(item.to)}`;
  }
  if (item.kind === 'up') return `${head}：用户认可 ${nameOf(item.to)}`;
  if (item.kind === 'down') return `${head}：用户否掉了 ${nameOf(item.from)}`;
  return `${head}：用户对 ${nameOf(item.from)} 不太满意，要求重选`;
};
return { TASTE_VERSION, TASTE_MAX, emptyTaste, normalizeTaste, briefPrint, similarity, addFeedback, modeScores, tasteBias, similarExamples, tasteSummary, describeItem };
})();

// ---- src/import.mjs
const __import = (() => {
// Painless legacy memory migration:
//   - Picks a JSON file via `folium.ui.pickFile({ accept: 'any' })` + `fetch(picked.url)`
//     with graceful fallback to `<input type="file">` on older hosts.
//   - Parses both `song:<source>:<id>` (`lyric-ai-director-plus` / `all-mode-director`)
//     and `decisions:<online?:><source>:<id>` (original `lyric-ai-director`).
//   - Gap-fills into `store` without clobbering existing memories, strips uninstalled
//     dead modes, resets imported manual picks to `locked: false`, and never throws
//     on corrupted JSON.

const { addFeedback, normalizeTaste } = __taste;

const SONG_KEY_PREFIX = 'song:';
const DECISION_KEY_PREFIX = 'decisions:';
const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB safety ceiling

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
const parseLegacyData = (rawInput) => {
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
const pickAndReadLegacyFile = async (folium) => {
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
const mergeLegacyIntoStore = async (store, parsed, liveModeIds = null) => {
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
return { MAX_IMPORT_BYTES, parseLegacyData, pickAndReadLegacyFile, mergeLegacyIntoStore };
})();

// ---- src/providers.mjs
const __providers = (() => {
// Endpoint presets, strict HTTPS / loopback protocol whitelist, and deterministic
// service endpoint normalization (single source of truth across auto-decide,
// background prefetch, testConnection, listModels, and credential binding).

const PROVIDERS = {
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
const THINKING_OFF = {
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

const thinkingMethodFor = ({ method, provider, url }) => {
  if (method && method !== 'auto') return method;
  if (PROVIDERS[provider]?.thinking) return PROVIDERS[provider].thinking;
  const host = String(url).toLowerCase();
  return HOST_RULES.find(([pattern]) => pattern.test(host))?.[1] ?? 'none';
};

const baseUrlFor = ({ provider, baseUrl }) => String(baseUrl ?? '').trim() || PROVIDERS[provider]?.url || '';

/** True ONLY for explicit local loopback hosts (`localhost`, `127.0.0.1`, `::1` / `[::1]`). */
const isStrictLoopbackHost = (hostname) => {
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
const normalizeServiceEndpoint = (rawBase) => {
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

const isLocalUrl = (url) => {
  const norm = normalizeServiceEndpoint(url);
  return Boolean(norm.ok && norm.isLoopback);
};

const endpointUrl = (base, endpoint) => {
  const raw = String(base ?? '').trim();
  if (!raw) return null;
  const norm = normalizeServiceEndpoint(raw);
  if (!norm.ok) {
    throw Object.assign(new Error(norm.reason), { code: norm.code });
  }
  const cleanEndpoint = String(endpoint ?? '').replace(/^\/+/, '');
  return `${norm.endpointKey}/${cleanEndpoint}${norm.query}`;
};
return { PROVIDERS, THINKING_OFF, thinkingMethodFor, baseUrlFor, isStrictLoopbackHost, normalizeServiceEndpoint, isLocalUrl, endpointUrl };
})();

// ---- src/llm.mjs
const __llm = (() => {
// OpenAI-compatible chat calls through `folium.net.fetch` (host-side, no CORS),
// enforcing strict HTTPS / loopback URL validation and execution-layer credential
// binding checks before any packet leaves the mod.

const { endpointUrl, normalizeServiceEndpoint } = __providers;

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

const usageOf = (usage) => ({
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

const chatJson = async ({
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

const listModels = async ({ fetch, baseUrl, apiKey, boundEndpointKey = undefined, authMode = undefined }) => {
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

const testConnection = async ({ fetch, baseUrl, apiKey, boundEndpointKey = undefined, authMode = undefined, model, thinkingFields, compat }) => {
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
return { usageOf, chatJson, listModels, testConnection };
})();

// ---- src/credentials.mjs
const __credentials = (() => {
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

const { normalizeServiceEndpoint } = __providers;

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

const createCredentialManager = ({ folium, store }) => {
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
return { createCredentialManager };
})();

// ---- src/director.mjs
const __director = (() => {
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

const { buildSongContext, cleanLines, songKeyOf, songTitleArtistOf, isSameTrackIdentity } = __song_context;
const { buildBriefMessages, parseBrief, buildDecideMessages, parseDecision, buildManualTuneMessages } = __prompts;
const { rankModes, inferSongAxes, pickTopCandidates } = __ranker;
const { sanitizeParams, sanitizeEffects } = __params;
const { createModeCatalog } = __mode_catalog;
const { readHostAnalysis, createAudioProbe, detectContradiction, summarizeAudioFingerprint } = __audio_probe;
const { parseLegacyData, pickAndReadLegacyFile, mergeLegacyIntoStore } = __import;
const { chatJson, testConnection } = __llm;
const { addFeedback, briefPrint, describeItem, emptyTaste, normalizeTaste, similarExamples, tasteBias, tasteSummary } = __taste;
const { baseUrlFor, isLocalUrl, normalizeServiceEndpoint, thinkingMethodFor, THINKING_OFF } = __providers;
const { createCredentialManager } = __credentials;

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

const isSafeMoment = (lines, pos) => {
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

const createDirector = ({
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
return { isSafeMoment, createDirector };
})();

// ---- src/evaluate.mjs
const __evaluate = (() => {
const createEvaluator = null;
return { createEvaluator };
})();

// ---- src/panel.mjs
const __panel = (() => {
// Player panel tab ("舞台总控") — v2.0.1 plain-language UI & Casting Room.
//   - Zero-drop click architecture: completely eliminates `ctx.every(1000)` polling;
//     driven by `director.onRender` + `computeRenderSignature` diffing + module-level
//     shared light poller active only during transient phases + pointer-hold deferral
//     with a 2000 ms automatic release guard.
//   - Plain-language UX: human-readable badges (`记忆命中` / `防撞车，临时换了个同风格` /
//     `📌 已锁定`, `宁静/正常/狂热`, `已听过校准/听歌感知中/按歌词预判`), single lock toggle,
//     and a default-collapsed "选角室 · 模组偏好" drawer.

const { PROFILES } = __profiles;
const { BEAT_EFFECTS } = __params;
const { describeItem } = __taste;

const POINTER_HOLD_MAX_MS = 2000;
const SHARED_POLL_MS = 800;
const TRANSIENT_PHASES = new Set([
  'waiting-lyrics',
  'briefing',
  'deciding',
  'waiting-gap',
  'tuning',
  'waiting-prepare',
  'fetching',
]);

// Module-level shared light timer: active only while at least one mounted panel is in a transient phase.
const activePollCallbacks = new Set();
let sharedPollTimer = null;

const syncSharedPoller = (callback, active) => {
  if (active) activePollCallbacks.add(callback);
  else activePollCallbacks.delete(callback);

  if (activePollCallbacks.size > 0 && !sharedPollTimer) {
    sharedPollTimer = setInterval(() => {
      for (const fn of [...activePollCallbacks]) fn();
    }, SHARED_POLL_MS);
    sharedPollTimer.unref?.();
  } else if (activePollCallbacks.size === 0 && sharedPollTimer) {
    clearInterval(sharedPollTimer);
    sharedPollTimer = null;
  }
};

const PHASES = {
  idle: '空闲',
  'waiting-lyrics': '等歌词',
  briefing: '正在读歌词…',
  deciding: '正在选模式…',
  'waiting-gap': '等句间空隙',
  applied: '已应用',
  remembered: '记忆命中',
  'user-memory': '记忆命中',
  'anti-repeat': '防撞车，临时换了个同风格',
  locked: '📌 已锁定',
  tuning: '正在调参数…',
  user: '你已手动切换',
  'no-key': '缺少密钥',
  'no-config': '还没设置好',
  'auth-pending': '待确认密钥',
  'insecure-url': '地址不安全',
  'invalid-url': '地址格式有误',
  'waiting-prepare': '提前准备中',
  fetching: '取歌词中',
  ready: '已准备好',
  skipped: '跳过',
  error: '出错',
};

const INTENSITY_LABELS = {
  calm: '动效：宁静',
  normal: '动效：正常',
  chaotic: '动效：狂热',
};

const AUDIO_BADGES = {
  calibrated: '已听过校准',
  listening: '听歌感知中',
  'lyrics-only': '按歌词预判',
};

const SOURCE_BADGES = {
  builtin: '内置',
  curated: '精选',
  ai: 'AI认识',
  custom: 'AI认识',
  unknown: '待认识',
};

const AXES = { motion: '运动', density: '密度', warmth: '温度', space: '纵深', story: '叙事' };
const pct = (value) => (typeof value === 'number' ? value.toFixed(2) : '—');

/** Pure state fingerprint used to skip redundant DOM rebuilds when nothing visible changed. */
const computeRenderSignature = (state, extra = {}) => {
  const cur = state?.current;
  const nxt = state?.next;
  return JSON.stringify({
    c: cur ? {
      k: cur.key,
      t: cur.song?.title,
      a: cur.song?.artist,
      p: cur.phase,
      m: cur.message,
      lk: Boolean(cur.locked),
      ab: cur.audioBadge,
      um: cur.userMode ?? null,
      tn: cur.tuned ?? null,
      d: cur.decision ? {
        mode: cur.decision.mode,
        alt: cur.decision.altMode ?? null,
        params: cur.decision.params,
        fx: cur.decision.fx,
        it: cur.decision.intensity,
        r: cur.decision.reason,
        cf: cur.decision.confidence,
      } : null,
      ap: cur.applied ?? null,
      br: cur.brief ? { s: cur.brief.summary, md: cur.brief.mood, tg: cur.brief.tags, v: cur.brief.visual, kn: cur.brief.known, cf: cur.brief.confidence } : null,
      rk: (cur.ranked ?? []).slice(0, 5).map((r) => [r.id, r.score]),
      u: cur.usage,
      th: Boolean(cur.thought),
      pr: Boolean(cur.prepared),
      tu: cur.tasteUsed ?? 0,
    } : null,
    n: nxt ? { k: nxt.key, t: nxt.song?.title, p: nxt.phase, m: nxt.message, dm: nxt.decision?.mode, dr: nxt.decision?.reason, u: nxt.usage } : null,
    tot: state?.totals,
    dm: Boolean(state?.describingMods),
    bt: state?.beat,
    it: state?.intensity,
    cs: state?.casting,
    md: (state?.modes ?? []).map((m) => [m.id, m.label, m.source, m.status, m.note, m.pace, m.valence]),
    ex: extra,
  });
};

const formatFxEntry = (id, value) => {
  const title = BEAT_EFFECTS[id]?.zh ?? id;
  if (!value?.on) return `${title} 关`;
  if (value.parts && Object.keys(value.parts).length > 0) {
    const partsText = Object.entries(value.parts).map(([k, v]) => `${k}:${v}`).join('/');
    return `${title} 开(${partsText})`;
  }
  return `${title} 开 ${value.strength ?? ''}`.trim();
};

const formatParamsReadable = (params) => Object.entries(params ?? {})
  .map(([k, v]) => `${k}: ${typeof v === 'number' ? Number(v.toFixed(3)) : String(v)}`)
  .join(' · ');

const CSS = `
  .ad { display: flex; flex-direction: column; gap: 2px; font: 13px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif;
    padding: 12px; color: inherit; font-variant-numeric: tabular-nums; }
  .ad h3 { font-size: 12.5px; margin: 16px 0 6px; padding-top: 10px;
    border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
    opacity: 0.78; font-weight: 600; letter-spacing: -0.01em; }
  .ad .song { font-size: 15px; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 2px; }
  .ad .status-line { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 4px 0 6px; }
  .ad .badge { display: inline-block; padding: 1px 8px; border-radius: 999px;
    background: color-mix(in srgb, currentColor 11%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 16%, transparent); font-size: 12px; opacity: 0.92; }
  .ad .tag-soft { font-size: 12px; opacity: 0.72; }
  .ad .tag-calibrated { font-size: 12px; padding: 0 7px; border-radius: 999px;
    background: color-mix(in srgb, #10b981 15%, transparent); opacity: 0.92; }
  .ad .muted { opacity: 0.62; font-size: 12px; }
  .ad .err { color: #e05a52; color: color-mix(in srgb, #e5534b 80%, currentColor); font-size: 12px; }
  .ad .warn { color: #c97a16; color: color-mix(in srgb, #d98218 78%, currentColor); font-size: 12px; margin: 4px 0; }
  .ad .stage-card { background: color-mix(in srgb, currentColor 4.5%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
    border-radius: 10px; padding: 10px 12px; margin: 6px 0; }
  .ad .stage-card h3.card-h3 { margin: 0 0 3px; padding-top: 0; border-top: 0; font-size: 11.5px; opacity: 0.6; }
  .ad .mode { font-size: 15px; font-weight: 600; margin: 2px 0; }
  .ad .alt-pill { display: inline-block; margin-top: 5px; padding: 2px 8px; border-radius: 6px; font-size: 11.5px;
    opacity: 0.84; background: color-mix(in srgb, currentColor 6%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 12%, transparent); }
  .ad details.detail-fold { margin-top: 6px; font-size: 11.5px; }
  .ad details.detail-fold > summary { cursor: pointer; opacity: 0.64; user-select: none; padding: 1px 0; }
  .ad details.detail-fold > summary:hover { opacity: 0.92; }
  .ad .detail-body { margin-top: 4px; padding: 6px 8px; border-radius: 6px;
    background: color-mix(in srgb, currentColor 4%, transparent); overflow-wrap: anywhere; word-break: break-word; }
  .ad .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .ad .stage-card .row { margin: 8px 0 0; }
  .ad .actions-wrap { display: flex; flex-direction: column; gap: 2px; margin: 4px 0; }
  .ad .actions-primary { margin: 4px 0 2px; }
  .ad .actions-sub { margin: 0; gap: 4px; }
  .ad button { font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 6px; cursor: pointer;
    border: 1px solid color-mix(in srgb, currentColor 20%, transparent); background: transparent;
    color: inherit; opacity: 0.86; white-space: nowrap;
    transition: opacity 160ms cubic-bezier(0.22, 1, 0.36, 1), background 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms cubic-bezier(0.22, 1, 0.36, 1); }
  .ad button:hover { opacity: 1; border-color: color-mix(in srgb, currentColor 38%, transparent);
    background: color-mix(in srgb, currentColor 8%, transparent); }
  .ad button.active { opacity: 1; font-weight: 600;
    border-color: color-mix(in srgb, currentColor 34%, transparent);
    background: color-mix(in srgb, currentColor 14%, transparent); }
  .ad button.btn-primary { font-weight: 600;
    background: color-mix(in srgb, currentColor 7%, transparent);
    border-color: color-mix(in srgb, currentColor 26%, transparent); }
  .ad button.btn-sub { border-color: transparent; font-size: 11.5px; padding: 2px 6px; opacity: 0.62; }
  .ad button.btn-sub:hover { opacity: 0.95;
    border-color: color-mix(in srgb, currentColor 18%, transparent);
    background: color-mix(in srgb, currentColor 6%, transparent); }
  .ad button.btn-compact { font-size: 11.5px; padding: 2px 8px; }
  .ad .seg { display: inline-flex; border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
    border-radius: 6px; overflow: hidden; }
  .ad .seg button { border: 0; border-right: 1px solid color-mix(in srgb, currentColor 16%, transparent);
    border-radius: 0; padding: 3px 8px; }
  .ad .seg button:last-child { border-right: 0; }
  .ad .axis-list { display: flex; flex-direction: column; gap: 4px; margin: 6px 0; }
  .ad .axis-row { display: flex; align-items: center; gap: 8px; font-size: 12px; }
  .ad .axis-label { width: 28px; flex-shrink: 0; }
  .ad .bar-track { flex: 1; height: 5px; border-radius: 999px;
    background: color-mix(in srgb, currentColor 12%, transparent); overflow: hidden; }
  .ad .bar { display: block; height: 100%; border-radius: 999px; background: currentColor; opacity: 0.62; }
  .ad .axis-val { width: 30px; text-align: right; flex-shrink: 0; }
  .ad .rank-list { display: flex; flex-direction: column; gap: 5px; margin: 4px 0; }
  .ad .rank-item { padding: 5px 8px; border-radius: 7px;
    background: color-mix(in srgb, currentColor 3.5%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 8%, transparent); }
  .ad .rank-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .ad .rank-info { display: flex; align-items: baseline; gap: 6px; min-width: 0; overflow: hidden; }
  .ad .rank-name { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ad .rank-score { font-size: 11.5px; flex-shrink: 0; }
  .ad .rank-tags { font-size: 11.5px; margin-top: 2px; overflow-wrap: anywhere; }
  .ad .guide { border: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
    border-radius: 8px; padding: 8px 10px; margin: 8px 0; font-size: 12px; }
  .ad .guide ol { margin: 4px 0 0 18px; padding: 0; }
  .ad .test { white-space: pre-wrap; font-size: 12px; margin: 6px 0; }
  .ad .cost-box { margin-top: 12px; padding-top: 8px;
    border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent); font-size: 11.5px; opacity: 0.56; }
  .ad details.casting { margin-top: 10px;
    border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent); padding-top: 8px; }
  .ad details.casting > summary { cursor: pointer; font-size: 13px; font-weight: 600; user-select: none; padding: 2px 0; }
  .ad .cast-item { padding: 6px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent); }
  .ad .cast-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: nowrap; }
  .ad .cast-title-wrap { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ad .cast-name.is-ban { opacity: 0.48; text-decoration: line-through; }
  .ad .cast-ctrl { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .ad .cast-item .seg button { padding: 2px 6px; font-size: 11.5px; opacity: 0.46; filter: grayscale(0.75); }
  .ad .cast-item .seg button:hover { opacity: 0.85; filter: grayscale(0.15); }
  .ad .cast-item .seg button.active { opacity: 1; filter: none; }
  .ad .cast-item .seg button.active.is-fav { background: color-mix(in srgb, #f59e0b 20%, transparent); }
  .ad .cast-item .seg button.active.is-normal { background: color-mix(in srgb, currentColor 12%, transparent); }
  .ad .cast-item .seg button.active.is-ban { background: color-mix(in srgb, #ef4444 20%, transparent); }
  .ad .cast-note-preview { font-size: 11.5px; opacity: 0.64; margin-top: 3px; overflow-wrap: anywhere; }
  .ad .cast-note { margin-top: 6px; display: flex; flex-direction: column; gap: 6px; }
  .ad .cast-note .row input[type="text"], .ad .auth-card .row input[type="password"] { flex: 1; min-width: 0; }
  .ad input[type="text"], .ad input[type="password"], .ad select { font: inherit; font-size: 12px; padding: 4px 8px; border-radius: 5px;
    border: 1px solid color-mix(in srgb, currentColor 26%, transparent); background: transparent; color: inherit; }
  @media (prefers-reduced-motion: reduce) { .ad button { transition: none; } }
`;

const mountPanel = (container, ctx, arg3, arg4 = null) => {
  const deps = typeof arg3?.getState === 'function'
    ? { director: arg3, host: arg4, evaluator: null, settings: () => ({ learnTaste: true, beatFx: true, priceIn: 0, priceOut: 0, currency: '¥', devTools: false }) }
    : (arg3 ?? {});
  const { director, evaluator = null, settings = () => ({ learnTaste: true, beatFx: true, priceIn: 0, priceOut: 0, currency: '¥', devTools: false }) } = deps;

  const doc = container?.ownerDocument ?? globalThis.document;
  const el = (tag, text, cls) => {
    const node = doc.createElement(tag);
    if (text !== undefined && text !== '') node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };

  const money = (value) => {
    const { priceIn = 0, priceOut = 0, currency = '¥' } = settings();
    return priceIn + priceOut > 0 ? `，约 ${currency}${(value ?? 0).toFixed(4)}` : '';
  };

  const style = el('style', CSS);
  const root = el('div', '', 'ad');
  const authBox = el('div');
  const view = el('div');
  const actions = el('div', '', 'actions-wrap');
  const result = el('div', '', 'muted');
  const testOut = el('div', '', 'test');
  const castingDetails = el('details', '', 'casting');
  const castingSummary = el('summary', '选角室 · 模组偏好');
  const castingBody = el('div');
  castingDetails.append(castingSummary, castingBody);
  const tasteBox = el('div');
  const evalBox = el('div');

  root.append(authBox, view, actions, result, testOut, castingDetails, tasteBox, evalBox);
  container.append(style, root);

  let disposed = false;
  let pointerHeld = false;
  let pointerGuardTimer = null;
  let releaseFlushTimer = null;
  let focusOutTimer = null;
  let authFocusOutTimer = null;
  let deferredRender = false;
  let lastSignature = '';
  let lastAuthSignature = '';
  let lastCastingSignature = '';
  let expandedNoteModeId = null;

  const EDITABLE_CASTING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
  const getActiveElement = () => container?.getRootNode?.()?.activeElement ?? doc?.activeElement ?? null;
  const isEditingInputIn = (box) => {
    const activeEl = getActiveElement();
    const tag = String(activeEl?.tagName ?? '').toUpperCase();
    return Boolean(activeEl && EDITABLE_CASTING_TAGS.has(tag) && box.contains?.(activeEl));
  };
  const isEditingCastingInput = () => isEditingInputIn(castingBody);
  const isEditingAuthInput = () => isEditingInputIn(authBox);
  const computeAuthSignature = (state) => JSON.stringify(state?.auth ?? null);
  const computeCastingSignature = (state) => JSON.stringify({
    dm: Boolean(state?.describingMods),
    cs: state?.casting,
    md: (state?.modes ?? []).map((m) => [m.id, m.label, m.source, m.status, m.note, m.pace, m.valence]),
    noteId: expandedNoteModeId,
  });

  const button = (label, run, cls = '') => {
    const node = el('button', label, cls);
    node.type = 'button';
    node.addEventListener('click', async () => {
      result.textContent = '进行中…';
      try {
        const msg = await run();
        result.textContent = msg ? String(msg) : '';
      } catch (error) {
        result.textContent = `出错：${error?.message ?? error}`;
      }
    });
    return node;
  };

  const actionsPrimary = el('div', '', 'row actions-primary');
  actionsPrimary.append(
    button('为这首歌决策', () => director.decideNow(), 'btn-primary'),
    button('重新挑选模式', () => director.decideNow({ force: true })),
  );
  const actionsSecondary = el('div', '', 'row actions-sub');
  actionsSecondary.append(
    button('重新理解整首歌', () => director.decideNow({ force: true, rebrief: true }), 'btn-sub'),
    button('恢复原来的设置', () => (director.restoreSnapshot ? director.restoreSnapshot() : director.restore()), 'btn-sub'),
    button('测试连接', async () => {
      testOut.textContent = '测试中…';
      const report = await director.testConnection();
      const lines = [];
      if (report.models) {
        lines.push(`模型列表：${report.models.length} 个${report.modelListed === false ? '（你填的模型名不在列表里，检查一下拼写）' : ''}`);
        if (report.models.length > 0) lines.push(report.models.slice(0, 40).join('  ') + (report.models.length > 40 ? '  …' : ''));
      } else if (report.modelsError) {
        lines.push(`模型列表：拿不到（${report.modelsError}）。有些服务商不提供列表，不影响使用`);
      }
      if (report.chat) {
        lines.push(`对话测试：成功，${report.chat.ms} ms，${report.chat.usage.input + report.chat.usage.output} token`);
        if (report.chat.thought) lines.push('⚠ 模型在“思考”：更贵也更慢。到设置里换一种“关闭思考”的方式，或换个不带思考的模型');
        if ((report.chat.compat?.drop ?? []).length > 0) lines.push(`已自动适配：这个接口不支持 ${report.chat.compat.drop.join('、')}`);
      } else if (report.chatError) {
        lines.push(`对话测试：失败——${report.chatError}`);
      } else {
        lines.push('还没填模型名：从上面的列表里挑一个填进设置');
      }
      testOut.textContent = lines.join('\n');
      return '测试完成';
    }, 'btn-sub'),
  );
  actions.append(actionsPrimary, actionsSecondary);

  const shortLabelForMode = (modeId, modesList = []) => {
    const hit = modesList.find((m) => m.id === modeId);
    if (hit?.label) return hit.label;
    if (PROFILES[modeId]?.name) return PROFILES[modeId].name;
    return modeId;
  };

  const labelForMode = (modeId, modesList = []) => {
    const hit = modesList.find((m) => m.id === modeId);
    if (hit?.label && hit.label !== modeId) return `${hit.label}（${modeId}）`;
    if (PROFILES[modeId]) return `${PROFILES[modeId].name}（${modeId}）`;
    return modeId;
  };

  const renderCastingRoom = (state) => {
    castingBody.replaceChildren();
    const modes = state.modes ?? [];
    const strategy = state.casting?.strategy ?? 'balanced';

    const stratRow = el('div', '', 'row');
    stratRow.append(el('span', '整体倾向：', 'muted'));
    const stratSeg = el('div', '', 'seg');
    for (const [val, text] of [['balanced', '平衡混排'], ['builtin', '多用内置'], ['mod', '多用模组']]) {
      const btn = button(text, () => director.setCastingStrategy(val), strategy === val ? 'active' : '');
      stratSeg.append(btn);
    }
    stratRow.append(stratSeg);
    castingBody.append(stratRow);

    if (state.describingMods) {
      castingBody.append(el('div', '正在后台静默认识新安装的模组…', 'muted'));
    }

    for (const mode of modes) {
      const curStatus = mode.status ?? 'normal';
      const item = el('div', '', 'cast-item');
      const head = el('div', '', 'cast-head');
      const titleWrap = el('div', '', 'cast-title-wrap');
      const srcBadge = SOURCE_BADGES[mode.source === 'custom' ? (mode.baseSource ?? 'custom') : mode.source] ?? '内置';
      const nameNode = el('span', mode.label || mode.id, curStatus === 'ban' ? 'cast-name is-ban' : 'cast-name');
      nameNode.setAttribute('title', labelForMode(mode.id, modes));
      titleWrap.append(
        nameNode,
        el('span', ` · ${srcBadge}`, 'muted'),
      );

      const ctrlWrap = el('div', '', 'cast-ctrl');
      const seg = el('div', '', 'seg');
      for (const [st, label] of [['fav', '⭐ 常用'], ['normal', '普通'], ['ban', '🚫 不用']]) {
        const segCls = curStatus === st ? `active is-${st}` : `is-${st}`;
        seg.append(button(label, () => director.setCastingPref(mode.id, { status: st }), segCls));
      }
      const noteToggle = el('button', expandedNoteModeId === mode.id ? '收起' : '备注', 'btn-sub');
      noteToggle.type = 'button';
      noteToggle.addEventListener('click', () => {
        expandedNoteModeId = expandedNoteModeId === mode.id ? null : mode.id;
        lastCastingSignature = '';
        flushRender();
      });
      ctrlWrap.append(seg, noteToggle);
      head.append(titleWrap, ctrlWrap);
      item.append(head);

      if (mode.note && expandedNoteModeId !== mode.id) {
        item.append(el('div', `“${mode.note}”`, 'cast-note-preview'));
      }

      if (expandedNoteModeId === mode.id) {
        const noteBox = el('div', '', 'cast-note');
        const input = el('input');
        input.type = 'text';
        input.value = mode.note ?? '';
        input.setAttribute('placeholder', '告诉 AI 它适合什么歌（例如：古风慢歌、赛博电音）');

        const saveBtn = button('保存备注', async () => {
          expandedNoteModeId = null;
          return director.setCastingPref(mode.id, { note: input.value });
        });
        const row = el('div', '', 'row');
        row.style.margin = '0';
        row.append(input, saveBtn);
        noteBox.append(row);
        item.append(noteBox);
      }

      castingBody.append(item);
    }

    const bottomActions = el('div', '', 'row');
    bottomActions.append(
      button('让 AI 重新认识新模组', () => director.redescribeMods()),
      button('导入旧版记忆', () => director.importLegacyData()),
    );
    castingBody.append(bottomActions);
  };

  const clearTasteBtn = button('清除口味记录', () => director.clearTaste());
  const renderTaste = (values, modes) => {
    tasteBox.replaceChildren();
    if (!values.learnTaste || typeof director.getTaste !== 'function') return;
    const { items = [], summary = '' } = director.getTaste();
    tasteBox.append(el('h3', `你的口味（${items.length} 条记录）`));
    if (items.length === 0) {
      tasteBox.append(el('div', '还没有记录。手动换模式（停留 8 秒以上）、点 👍 / 👎 都会记下来，之后相似的歌会参考。', 'muted'));
      return;
    }
    if (summary) tasteBox.append(el('div', summary));
    const shortName = (id) => modes.find((m) => m.id === id)?.label ?? PROFILES[id]?.name ?? id;
    for (const item of items.slice(-5).reverse()) {
      tasteBox.append(el('div', `· ${describeItem(item, shortName)}`, 'muted'));
    }
    const row = el('div', '', 'row');
    row.append(clearTasteBtn);
    tasteBox.append(row);
  };

  const evalOut = el('div', '', 'test');
  const evalActions = el('div', '', 'row');
  if (evaluator) {
    evalActions.append(
      button('运行评测', () => evaluator.evaluate()),
      button('重新理解后评测', () => evaluator.evaluate({ rebrief: true })),
      button('复制评测结果（JSON）', async () => {
        const report = await evaluator.getReport();
        if (!report) return '还没有评测结果';
        await globalThis.navigator?.clipboard?.writeText(JSON.stringify(report, null, 1));
        return '已复制到剪贴板';
      }),
    );
  }
  const renderEval = (values, modes) => {
    evalBox.replaceChildren();
    if (!evaluator || !values.devTools) return;
    evalBox.append(el('h3', '评测集（开发者）'), evalActions, evalOut);
    const run = evaluator.getRun();
    if (!run) {
      evalOut.textContent = '用内置的 42 首歌跑一遍完整流程，对照人工标注算命中率。简报会缓存，第二次起只花第 2 步的钱。';
      return;
    }
    const lines = [run.running ? `进行中 ${run.done}/${run.total}…` : ''];
    if (run.summary) {
      const s = run.summary;
      lines.push(`AI 命中 ${s.aiHit}%　本地第一名 ${s.localTop1}%　本地前三 ${s.localTop3}%　用了 ${s.distinctModes} 种模式　有效 ${s.scored}/${s.songs}`);
      if (s.holdout?.songs) {
        lines.push(`　调参集 ${s.tuned.songs} 首：AI ${s.tuned.aiHit}% / 第一名 ${s.tuned.localTop1}% / 前三 ${s.tuned.localTop3}%`);
        lines.push(`　保留集 ${s.holdout.songs} 首（没用来调参）：AI ${s.holdout.aiHit}% / 第一名 ${s.holdout.localTop1}% / 前三 ${s.holdout.localTop3}%`);
      }
      lines.push(`用量：${s.usage.calls} 次调用，输入 ${s.usage.input} / 输出 ${s.usage.output} token${money(s.usage.cost)}`);
    }
    for (const row of run.rows) {
      lines.push(row.error
        ? `✗ ${row.title}：${row.error}`
        : `${row.hit ? '✓' : '✗'} ${row.title} → ${labelForMode(row.decision.mode, modes)}（可接受：${row.accept.join('、')}；本地前三 ${row.top.slice(0, 3).map((item) => item.id).join('、')}）`);
    }
    evalOut.textContent = lines.filter(Boolean).join('\n');
  };

  const renderAuthGuard = (state) => {
    authBox.replaceChildren();
    const auth = state?.auth;
    if (!auth || auth.readyForAuto || auth.status === 'no-config') return;

    if (auth.status === 'insecure-url' || auth.status === 'invalid-url') {
      const card = el('div', '', 'guide auth-card');
      card.append(
        el('div', auth.message || '当前接口地址未通过安全校验，已暂停请求。', 'err'),
      );
      authBox.append(card);
      return;
    }

    if (auth.status === 'auth-pending' || auth.status === 'no-key') {
      const card = el('div', '', 'guide auth-card');
      let titleText;
      if (auth.isLoopback) {
        titleText = '已切换到本机服务地址：已暂停自动请求与预取（旧密钥绝不发往本机服务）。';
      } else if (auth.hasLegacyKey) {
        titleText = '升级或切换地址后旧密钥归属待确认：已暂停自动请求与预取，请确认或重新填写密钥后恢复。';
      } else if (auth.status === 'auth-pending') {
        titleText = '服务地址已变更：当前地址尚未绑定密钥，已暂停自动请求与预取。';
      } else {
        titleText = '当前服务地址尚未绑定 API 密钥：';
      }
      card.append(el('div', titleText, auth.status === 'auth-pending' ? 'warn' : ''));
      if (auth.endpointKey) {
        card.append(el('div', `目标地址：${auth.endpointKey}`, 'muted'));
      }

      if (auth.isLoopback && typeof director.confirmKeylessLocalEndpoint === 'function') {
        const localRow = el('div', '', 'row');
        localRow.append(
          button('确认本机无密钥模式', () => director.confirmKeylessLocalEndpoint(), 'btn-primary'),
        );
        if (auth.hasLegacyKey && typeof director.clearUnboundKey === 'function') {
          localRow.append(button('清空旧密钥', () => director.clearUnboundKey(), 'btn-sub'));
        }
        card.append(localRow);
      }

      if (typeof director.saveEndpointApiKey === 'function') {
        const keyInput = el('input');
        keyInput.type = 'password';
        keyInput.setAttribute('placeholder', auth.isLoopback ? '若本机服务需密钥可单独填写' : '填写并绑定到此地址的新密钥');
        const saveKeyBtn = button(auth.isLoopback ? '保存本机密钥' : '保存并绑定密钥', async () => {
          const val = keyInput.value;
          keyInput.value = '';
          return director.saveEndpointApiKey(val);
        }, auth.isLoopback ? '' : 'btn-primary');
        const inputRow = el('div', '', 'row');
        inputRow.append(keyInput, saveKeyBtn);
        card.append(inputRow);
      }

      if (!auth.isLoopback && auth.hasLegacyKey && typeof director.confirmLegacyKeyForCurrentEndpoint === 'function') {
        const legacyRow = el('div', '', 'row');
        legacyRow.append(
          button('确认旧密钥归属此地址', () => director.confirmLegacyKeyForCurrentEndpoint()),
        );
        if (typeof director.clearUnboundKey === 'function') {
          legacyRow.append(button('清空旧密钥', () => director.clearUnboundKey(), 'btn-sub'));
        }
        card.append(legacyRow);
      }

      authBox.append(card);
    }
  };

  const flushRender = () => {
    if (disposed) return;
    if (pointerHeld) {
      deferredRender = true;
      return;
    }
    deferredRender = false;

    const state = director.getState();
    const values = settings();
    const tasteCount = values.learnTaste && typeof director.getTaste === 'function' ? director.getTaste().items.length : 0;
    const evalRun = evaluator && values.devTools ? evaluator.getRun() : null;
    const sig = computeRenderSignature(state, {
      tasteCount,
      evalDone: evalRun ? `${evalRun.running}:${evalRun.done}` : '',
    });
    const authSig = computeAuthSignature(state);
    const castingSig = computeCastingSignature(state);

    const isTransient = TRANSIENT_PHASES.has(state.current?.phase)
      || TRANSIENT_PHASES.has(state.next?.phase)
      || Boolean(state.describingMods)
      || Boolean(evalRun?.running);
    syncSharedPoller(flushRender, isTransient);

    const mainChanged = sig !== lastSignature;
    const authChanged = authSig !== lastAuthSignature;
    const castingChanged = castingSig !== lastCastingSignature;
    if (!mainChanged && !authChanged && !castingChanged) return;

    if (authChanged && !isEditingAuthInput()) {
      lastAuthSignature = authSig;
      renderAuthGuard(state);
    }

    const { current, next, totals, beat, intensity, modes = [] } = state;
    const modeName = (id) => labelForMode(id, modes);
    const shortModeName = (id) => shortLabelForMode(id, modes);
    if (mainChanged) {
      lastSignature = sig;
      view.replaceChildren();

    if (['no-config', 'no-key'].includes(current?.phase) || (!values.model && !values.baseUrl && values.provider === 'custom')) {
      const guide = el('div', '', 'guide');
      guide.append(el('div', '第一次使用：'));
      const steps = el('ol');
      for (const step of [
        '打开 设置 → 模组 → 花笺出品 · AI 歌词舞台总控',
        '“服务商”选你在用的（任何兼容 OpenAI 接口的都行，列表里没有就选“自定义”填地址）',
        '填 API 密钥（本机的 Ollama、LM Studio 不用填）',
        '回到这里点“测试连接”，从列表里挑一个模型名填进设置',
      ]) steps.append(el('li', step));
      guide.append(steps);
      view.append(guide);
    }

    if (!current) {
      view.append(el('div', '现在没有在播放的歌', 'muted'));
    } else {
      view.append(el('div', `${current.song.title} - ${current.song.artist}`, 'song'));

      const statusRow = el('div', '', 'status-line');
      statusRow.append(el('span', PHASES[current.phase] ?? current.phase, 'badge'));

      const shownIntensity = current.decision?.intensity ?? intensity ?? 'normal';
      if (INTENSITY_LABELS[shownIntensity]) {
        statusRow.append(el('span', INTENSITY_LABELS[shownIntensity], 'tag-soft'));
      }
      const audioKey = current.audioBadge ?? 'lyrics-only';
      const audioLabel = AUDIO_BADGES[audioKey] ?? AUDIO_BADGES['lyrics-only'];
      statusRow.append(el('span', audioKey === 'calibrated' ? audioLabel : `· ${audioLabel}`, audioKey === 'calibrated' ? 'tag-calibrated' : 'tag-soft'));
      view.append(statusRow);

      if (current.message) {
        const msgCls = ['error', 'no-key', 'no-config', 'insecure-url', 'invalid-url'].includes(current.phase)
          ? 'err'
          : (current.phase === 'auth-pending' ? 'warn' : 'muted');
        view.append(el('div', current.message, msgCls));
      }
      if (current.thought) {
        view.append(el('div', '⚠ 这个模型在“思考”，更贵也更慢：到设置里换一种“关闭思考”的方式，或换个模型', 'warn'));
      }

      const stageCard = el('div', '', 'stage-card');
      const decision = current.decision;
      if (decision) {
        stageCard.append(el('h3', '当前舞台', 'card-h3'));
        stageCard.append(el('div', modeName(decision.mode), 'mode'));
        if (decision.reason) stageCard.append(el('div', decision.reason));
        if (decision.altMode && decision.altMode !== decision.mode) {
          stageCard.append(el('div', `防撞备选：${modeName(decision.altMode)}（撞车时自动换用）`, 'alt-pill'));
        }

        const applied = current.applied;
        const ownApply = applied?.mode === decision.mode ? applied : null;
        const params = ownApply?.written && Object.keys(ownApply.written).length > 0 ? ownApply.written : decision.params;
        const fx = ownApply?.fx && Object.keys(ownApply.fx).length > 0 ? ownApply.fx : decision.fx;
        const detailLines = [];
        if (params && Object.keys(params).length > 0) {
          detailLines.push(el('div', `参数：${formatParamsReadable(params)}`, 'muted'));
        }
        if (fx && Object.keys(fx).length > 0) {
          const text = Object.entries(fx).map(([id, val]) => formatFxEntry(id, val)).join('，');
          detailLines.push(el('div', `鼓点效果：${text}`, 'muted'));
        } else if (beat && Object.keys(BEAT_EFFECTS).some((id) => id.startsWith(`${decision.mode}.`))) {
          let why;
          if (beat === 'off') why = 'Folia 的智能动感是关的，打开后（歌词样式 → 全局）AI 会一起安排';
          else if (!values.beatFx) why = '由你自己设；在设置里打开“同时调整智能动感”可交给 AI';
          else why = '这首是之前定的，没安排鼓点效果；点“重新挑选模式”可让 AI 一起安排';
          detailLines.push(el('div', `鼓点效果：${why}`, 'muted'));
        }
        for (const note of applied?.notes ?? []) detailLines.push(el('div', `· ${note}`, 'muted'));
        if (decision.confidence) detailLines.push(el('div', `把握 ${pct(decision.confidence)}`, 'muted'));

        if (detailLines.length > 0) {
          const detailFold = el('details', '', 'detail-fold');
          const detailBody = el('div', '', 'detail-body');
          detailBody.append(...detailLines);
          detailFold.append(el('summary', '已调参数与鼓点细节'), detailBody);
          stageCard.append(detailFold);
        }

        if (current.userMode && current.userMode !== decision.mode) {
          stageCard.append(el('h3', '你换成的模式'));
          stageCard.append(el('div', modeName(current.userMode), 'mode'));
          const tuned = current.tuned?.mode === current.userMode ? current.tuned : null;
          if (tuned?.reason) stageCard.append(el('div', tuned.reason));
          const mine = applied?.mode === current.userMode && Object.keys(applied.written ?? {}).length > 0 ? applied.written : tuned?.params;
          if (mine && Object.keys(mine).length > 0) {
            const mineFold = el('details', '', 'detail-fold');
            const mineBody = el('div', `参数（AI 按这首歌调的）：${formatParamsReadable(mine)}`, 'detail-body muted');
            mineFold.append(el('summary', '已调参数细节'), mineBody);
            stageCard.append(mineFold);
          } else if (current.phase !== 'tuning') {
            stageCard.append(el('div', '参数：沿用这个模式现有的设置', 'muted'));
          }
        }

        if (current.tasteUsed) stageCard.append(el('div', `参考了 ${current.tasteUsed} 条你在相似歌上的口味记录`, 'muted'));
      }

      const quickRow = el('div', '', 'row');
      quickRow.append(
        button(current.locked ? '🔓 取消锁定' : '📌 锁定这首歌', () => director.toggleLockCurrent(), current.locked ? 'active' : ''),
      );
      if (decision && values.learnTaste && current.brief) {
        quickRow.append(
          button('👍 合适', () => director.feedback('up')),
          button('👎 不合适，换一个', () => director.feedback('down')),
        );
      }
      stageCard.append(quickRow);
      view.append(stageCard);

      const brief = current.brief;
      if (brief) {
        view.append(el('h3', '歌曲简报'));
        if (brief.summary) view.append(el('div', brief.summary));
        view.append(el('div', `情绪：${(brief.mood ?? []).join('、')}　标签：${(brief.tags ?? []).join('、')}`, 'muted'));
        if (brief.arc) view.append(el('div', `走势：${brief.arc}`, 'muted'));
        if (brief.contrast) view.append(el('div', `反差：${brief.contrast}`, 'muted'));
        if (brief.visual) {
          const axisList = el('div', '', 'axis-list');
          for (const [axis, label] of Object.entries(AXES)) {
            const value = Math.max(0, Math.min(1, Number(brief.visual[axis]) || 0));
            const row = el('div', '', 'axis-row');
            const track = el('div', '', 'bar-track');
            const bar = el('span', '', 'bar');
            bar.style.width = `${Math.round(value * 100)}%`;
            track.append(bar);
            row.append(
              el('span', label, 'axis-label muted'),
              track,
              el('span', pct(value), 'axis-val muted'),
            );
            axisList.append(row);
          }
          view.append(axisList);
        }
        view.append(el('div', `${brief.known ? '模型认识这首歌' : '按歌词与听感综合判断'}　把握 ${pct(brief.confidence)}`, 'muted'));
      }

      if (current.ranked?.length) {
        view.append(el('h3', '本地打分（前 5，不满意可以直接换）'));
        const showing = current.userMode ?? current.decision?.mode;
        const rankList = el('div', '', 'rank-list');
        for (const item of current.ranked.slice(0, 5)) {
          const itemEl = el('div', '', 'rank-item');
          itemEl.setAttribute('data-mode', item.id);
          const topRow = el('div', '', 'rank-top');
          const infoWrap = el('div', '', 'rank-info');
          const nameEl = el('span', shortModeName(item.id), 'rank-name');
          nameEl.setAttribute('title', modeName(item.id));
          infoWrap.append(nameEl, el('span', item.score.toFixed(3), 'rank-score muted'));

          const pickWrap = el('div', '', 'rank-pick');
          if (item.id === showing) pickWrap.append(el('span', '当前', 'muted'));
          else pickWrap.append(button('换成', () => director.chooseMode(item.id), 'btn-compact'));

          topRow.append(infoWrap, pickWrap);
          itemEl.append(topRow);

          const whyFit = item.why?.fit ?? [];
          const whyAvoid = item.why?.avoid ?? [];
          const whyTags = [...whyFit.map((tag) => `+${tag}`), ...whyAvoid.map((tag) => `−${tag}`)];
          if (whyTags.length > 0) {
            itemEl.append(el('div', whyTags.join(' '), 'rank-tags muted'));
          }
          rankList.append(itemEl);
        }
        view.append(rankList);
      }

      if (current.prepared) view.append(el('div', '这首歌是提前准备好的，切歌时直接套用', 'muted'));

      if (next) {
        view.append(el('h3', '下一首'));
        const row = el('div');
        row.append(el('span', PHASES[next.phase] ?? next.phase, 'badge'), el('span', ` ${next.song.title} - ${next.song.artist}`));
        view.append(row);
        if (next.decision) view.append(el('div', `→ ${modeName(next.decision.mode)}${next.decision.reason ? `：${next.decision.reason}` : ''}`, 'muted'));
        else if (next.message) view.append(el('div', next.message, next.phase === 'error' ? 'err' : 'muted'));
      }

      const usage = current.usage ?? { calls: 0, input: 0, output: 0, cached: 0, cost: 0 };
      const costBox = el('div', '', 'cost-box');
      costBox.append(el('div', usage.calls > 0
        ? `本首花费：${usage.calls} 次调用，输入 ${usage.input}（缓存 ${usage.cached}）/ 输出 ${usage.output} token${money(usage.cost)}`
        : '本首花费：0 次调用'));
      if (next?.usage?.calls > 0) {
        costBox.append(el('div', `提前准备下一首：${next.usage.calls} 次调用，输入 ${next.usage.input} / 输出 ${next.usage.output} token${money(next.usage.cost)}`));
      }
      costBox.append(el('div', `累计：${totals?.calls ?? 0} 次调用，输入 ${totals?.input ?? 0} / 输出 ${totals?.output ?? 0} token${money(totals?.cost ?? 0)}`));
      view.append(costBox);
    }

    if (!current) {
      view.append(el('div', `累计：${totals?.calls ?? 0} 次调用，输入 ${totals?.input ?? 0} / 输出 ${totals?.output ?? 0} token${money(totals?.cost ?? 0)}`, 'cost-box'));
    }
    renderTaste(values, modes);
    renderEval(values, modes);
    }

    if (castingChanged) {
      if (!isEditingCastingInput()) {
        lastCastingSignature = castingSig;
        renderCastingRoom(state);
      }
    }
  };

  authBox.addEventListener('focusout', () => {
    if (authFocusOutTimer) clearTimeout(authFocusOutTimer);
    authFocusOutTimer = setTimeout(() => {
      authFocusOutTimer = null;
      if (disposed) return;
      if (!isEditingAuthInput()) {
        flushRender();
      }
    }, 0);
    authFocusOutTimer.unref?.();
  });

  castingBody.addEventListener('focusout', () => {
    if (focusOutTimer) clearTimeout(focusOutTimer);
    focusOutTimer = setTimeout(() => {
      focusOutTimer = null;
      if (disposed) return;
      if (!isEditingCastingInput()) {
        flushRender();
      }
    }, 0);
    focusOutTimer.unref?.();
  });

  const releasePointerHold = () => {
    if (pointerGuardTimer) {
      clearTimeout(pointerGuardTimer);
      pointerGuardTimer = null;
    }
    if (!pointerHeld) return;
    pointerHeld = false;
    if (deferredRender) {
      if (releaseFlushTimer) clearTimeout(releaseFlushTimer);
      releaseFlushTimer = setTimeout(() => {
        releaseFlushTimer = null;
        if (!disposed && !pointerHeld && deferredRender) flushRender();
      }, 0);
      releaseFlushTimer.unref?.();
    }
  };

  root.addEventListener('pointerdown', () => {
    pointerHeld = true;
    if (releaseFlushTimer) {
      clearTimeout(releaseFlushTimer);
      releaseFlushTimer = null;
    }
    if (pointerGuardTimer) clearTimeout(pointerGuardTimer);
    pointerGuardTimer = setTimeout(() => {
      pointerGuardTimer = null;
      pointerHeld = false;
      if (deferredRender) flushRender();
    }, POINTER_HOLD_MAX_MS);
    pointerGuardTimer.unref?.();
  });
  root.addEventListener('pointerup', releasePointerHold);
  root.addEventListener('pointercancel', releasePointerHold);

  const unsubDirector = typeof director.onRender === 'function'
    ? director.onRender(flushRender)
    : (typeof deps.onRender === 'function' ? deps.onRender(flushRender) : () => {});

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    syncSharedPoller(flushRender, false);
    if (pointerGuardTimer) {
      clearTimeout(pointerGuardTimer);
      pointerGuardTimer = null;
    }
    if (releaseFlushTimer) {
      clearTimeout(releaseFlushTimer);
      releaseFlushTimer = null;
    }
    if (focusOutTimer) {
      clearTimeout(focusOutTimer);
      focusOutTimer = null;
    }
    if (authFocusOutTimer) {
      clearTimeout(authFocusOutTimer);
      authFocusOutTimer = null;
    }
    unsubDirector?.();
  };
  ctx?.onDispose?.(cleanup);

  flushRender();
  return cleanup;
};
return { computeRenderSignature, mountPanel };
})();

// ---- src/client.mjs (entry)
// 花笺出品 · AI 歌词舞台总控 2.0（听感双核版）— Folium 2 client entry point.
// Wires settings, live audio perception `stageLayers`, dual visualizer events,
// player panel tab, and commands to the dual-core director.

const { isHostSupported, createHostAdapter } = __host_adapter;
const { createStore } = __store;
const { createDirector } = __director;
const { createEvaluator } = __evaluate;
const { mountPanel } = __panel;
const { PROVIDERS } = __providers;

const PANEL_ID = 'director';
const T = (zh, en) => ({ 'zh-CN': zh, en });

const PROVIDER_OPTIONS = Object.entries(PROVIDERS).map(([value, provider]) => ({ value, label: T(provider.label, provider.label) }));

const SETTINGS = [
  { key: 'provider', type: 'select', group: T('接口', 'API'), label: T('服务商', 'Provider'),
    description: T('任何兼容 OpenAI 接口的服务都能用；列表里没有的选“自定义”并填接口地址', 'Any OpenAI-compatible API works; pick "custom" for others'),
    defaultValue: 'custom', options: PROVIDER_OPTIONS },
  { key: 'baseUrl', type: 'text', group: T('接口', 'API'), label: T('接口地址', 'API base URL'),
    description: T('选了服务商可以留空；填了就以这里为准。仅支持 https:// 或本机回环 http://localhost / 127.0.0.1 / [::1]', 'Leave empty to use preset; HTTPS or local loopback HTTP only'),
    defaultValue: '', placeholder: 'https://api.example.com/v1' },
  { key: 'model', type: 'text', group: T('接口', 'API'), label: T('模型', 'Model'),
    description: T('填服务商给的模型名；不确定就先点面板里的“测试连接”看可用列表。推荐便宜、快、不带思考的模型', 'The model id from your provider; "Test connection" lists them'),
    defaultValue: '', placeholder: 'gpt-4o-mini / deepseek-chat / qwen-plus …' },
  { key: 'apiKey', type: 'secret', group: T('接口', 'API'), label: T('API 密钥', 'API key'),
    description: T('由 Folia 加密保存，并按规范化接口地址独立绑定（切换服务商或切到本机服务时旧密钥绝不外发）。本机 Ollama / LM Studio 可留空', 'Encrypted by Folia and bound per normalized endpoint; never sent to other endpoints or local servers') },
  { key: 'thinking', type: 'select', group: T('接口', 'API'), label: T('关闭“思考”', 'Turn reasoning off'),
    description: T('很多模型默认先“思考”，费用翻 2–3 倍、耗时 20–60 秒，这个任务用不上。“自动”按服务商选择关闭方式；面板提示“模型在思考”时再手动换一种', 'Reasoning costs 2-3x and is not needed here'),
    defaultValue: 'auto', options: [
      { value: 'auto', label: T('自动（推荐）', 'Auto (recommended)') },
      { value: 'thinking', label: T('thinking: disabled（DeepSeek、智谱、豆包）', 'thinking: disabled') },
      { value: 'enable_thinking', label: T('enable_thinking: false（通义千问、硅基流动）', 'enable_thinking: false') },
      { value: 'reasoning_effort', label: T('reasoning_effort: low（OpenAI、Gemini）', 'reasoning_effort: low') },
      { value: 'reasoning_effort_none', label: T('reasoning_effort: none（OpenAI 新模型、Gemini）', 'reasoning_effort: none') },
      { value: 'none', label: T('不发送（模型本身不思考时）', 'Send nothing') },
    ] },
  { key: 'temperature', type: 'number', group: T('接口', 'API'), label: T('温度', 'Temperature'),
    description: T('越低越稳定', 'Lower is steadier'), defaultValue: 0.3, min: 0, max: 1, step: 0.05 },
  { key: 'autoDecide', type: 'boolean', group: T('行为', 'Behaviour'), label: T('换歌时自动决策', 'Decide on every song change'), defaultValue: true },
  { key: 'applyParams', type: 'boolean', group: T('行为', 'Behaviour'), label: T('同时调整参数', 'Apply parameters too'),
    description: T('关闭则只切换模式。第一次改动前会自动按需快照，随时可恢复原样', 'Off: switch the mode only'), defaultValue: true },
  { key: 'beatFx', type: 'boolean', group: T('行为', 'Behaviour'), label: T('同时调整智能动感（鼓点效果）', 'Set beat effects too'),
    description: T('需要先在 Folia 的歌词样式→全局里打开智能动感。AI 会按歌曲节奏安排鼓点与分部强度', 'Needs Smart beat on in Folia'), defaultValue: true },
  { key: 'adjustIntensity', type: 'boolean', group: T('行为', 'Behaviour'), label: T('同时调整全局动效强度', 'Adjust animation intensity too'),
    description: T('按歌曲动静与情绪自动切换 宁静 / 正常 / 狂热；你在播放器里手动调过动效强度后本首自动让步', 'Switch between calm / normal / chaotic per song'), defaultValue: true },
  { key: 'audioProbe', type: 'boolean', group: T('听感与模组', 'Audio & Mods'), label: T('开启真实听感感知与听后校准', 'Enable live audio perception & recalibration'),
    description: T('静默感知歌曲真实能量与低频鼓点（零画面开销，绝不上传音频），自动纠正“丧词快歌”纯文字误判', 'Perceives live energy locally to fix lyrics-only misjudgments'), defaultValue: true },
  { key: 'describeMods', type: 'boolean', group: T('听感与模组', 'Audio & Mods'), label: T('自动认识新安装的第三方模组', 'Auto-recognize new third-party mods'),
    description: T('检测到未收录的第三方歌词模组时，在后台静默生成一次视觉画像并持久缓存，绝不卡切歌', 'Recognize unknown third-party mods silently in background'), defaultValue: true },
  { key: 'learnTaste', type: 'boolean', group: T('行为', 'Behaviour'), label: T('学习我的口味', 'Learn my taste'),
    description: T('手动换模式、点 👍 / 👎 会被记下（最近 30 条），之后相似的歌会参考。可在面板里清除', 'Manual switches and 👍 / 👎 shape later picks'), defaultValue: true },
  { key: 'remember', type: 'boolean', group: T('行为', 'Behaviour'), label: T('记住每首歌的选择', 'Remember each song'), defaultValue: true },
  { key: 'prefetch', type: 'boolean', group: T('行为', 'Behaviour'), label: T('提前为下一首做准备', 'Prepare the next song'),
    description: T('当前这首放着时就先决定好队列里的下一首，切歌瞬间直接防撞套用', 'Decide the next queued song in the background'), defaultValue: true },
  { key: 'economy', type: 'boolean', group: T('行为', 'Behaviour'), label: T('省钱模式', 'Economy mode'),
    description: T('本地打分第一名明显领先时跳过第 2 步', 'Skip step 2 when the local ranking is clear'), defaultValue: false },
  { key: 'userHint', type: 'text', group: T('行为', 'Behaviour'), label: T('偏好提示（可选）', 'Preference hint'),
    description: T('例如“整体安静一点”“少用群唱”', 'e.g. "calmer overall"'), defaultValue: '' },
  { key: 'currency', type: 'select', group: T('花费显示', 'Cost'), label: T('货币', 'Currency'), defaultValue: 'CNY', options: [
    { value: 'CNY', label: T('人民币 ¥', 'CNY ¥') },
    { value: 'USD', label: T('美元 $', 'USD $') },
  ] },
  { key: 'priceIn', type: 'number', group: T('花费显示', 'Cost'), label: T('输入单价（每百万 token）', 'Input price per 1M tokens'),
    description: T('照服务商价格页填，只用于面板估算花费；填 0 只显示 token 数', 'From the price page of your provider; 0 shows tokens only'), defaultValue: 0, min: 0, max: 200, step: 0.01 },
  { key: 'priceOut', type: 'number', group: T('花费显示', 'Cost'), label: T('输出单价（每百万 token）', 'Output price per 1M tokens'), defaultValue: 0, min: 0, max: 400, step: 0.01 },
  ...(createEvaluator ? [{ key: 'devTools', type: 'boolean', group: T('开发者', 'Developer'), label: T('显示评测工具', 'Show evaluation tools'),
    description: T('在面板和命令面板里加“评测”：用内置的 42 首歌跑一遍，看选择和人工标注对得上多少。一次约 60 次调用', 'Run the built-in 42-song evaluation; about 60 calls'), defaultValue: false }] : []),
];

export default async function activate(folium) {
  if (!isHostSupported(folium)) {
    try {
      folium.ui?.toast?.('花笺出品 · AI 歌词舞台总控 2.0 需要 Folia 0.8.0（Folium 2 / 1.8+）或更新版本', { type: 'error' });
    } catch {}
    return undefined;
  }

  const section = folium.registries.settingsSections.register({
    id: 'main',
    label: T('花笺出品 · AI 歌词舞台总控', 'Huajian · AI Lyric Stage Control'),
    description: T('选服务商、填模型名和 API 密钥，然后在播放器面板「舞台总控」里点“测试连接”', 'Pick a provider, model and key, then "Test connection" in the Stage Control panel'),
    settings: SETTINGS,
  });

  const settings = () => {
    const values = section.settings.get();
    return {
      provider: String(values.provider ?? 'custom'),
      baseUrl: String(values.baseUrl ?? '').trim(),
      model: String(values.model ?? '').trim(),
      thinking: String(values.thinking ?? 'auto'),
      temperature: Number(values.temperature ?? 0.3),
      autoDecide: values.autoDecide !== false,
      applyParams: values.applyParams !== false,
      beatFx: values.beatFx !== false,
      adjustIntensity: values.adjustIntensity !== false,
      audioProbe: values.audioProbe !== false,
      describeMods: values.describeMods !== false,
      learnTaste: values.learnTaste !== false,
      remember: values.remember !== false,
      prefetch: values.prefetch !== false,
      economy: values.economy === true,
      userHint: String(values.userHint ?? '').trim().slice(0, 100),
      currency: values.currency === 'USD' ? '$' : '¥',
      priceIn: Number(values.priceIn ?? 0),
      priceOut: Number(values.priceOut ?? 0),
      devTools: values.devTools === true && Boolean(createEvaluator),
    };
  };

  const host = createHostAdapter(folium);
  const store = createStore(folium.storage, folium.log);
  const director = createDirector({
    folium,
    host,
    store,
    settings,
  });
  const evaluator = createEvaluator?.({ folium, store, settings, ...director.forEvaluation() }) ?? null;

  folium.events.on('playback.songChanged', ({ song }) => director.onSongChanged(song));
  folium.events.on('lyrics.loaded', ({ song, lines }) => director.onLyricsLoaded(song, lines));
  folium.events.on('theme.changed', ({ theme }) => director.onThemeChanged(theme));
  host.onModeChanged((mode, origin) => director.onModeChanged(mode, origin));
  host.onAnimationIntensityChanged((intensity, origin) => director.onAnimationIntensityChanged(intensity, origin));
  folium.events.on('playback.queueChanged', () => director.onQueueChanged());
  folium.events.on('playback.loopModeChanged', () => director.onQueueChanged());

  folium.secrets.subscribe((key) => {
    if (key === 'apiKey') director.onSecretChanged();
  });
  section.settings.onChange(() => {
    director.onSetupChanged();
    syncEvalCommand();
  });

  if (folium.registries.stageLayers?.register) {
    folium.registries.stageLayers.register({
      id: 'audio-probe',
      slot: 'player.stage.back',
      interactive: false,
      mount: (container, ctx) => director.audioProbe.mount(container, ctx),
    });
  }

  folium.registries.playerPanelTabs.register({
    id: PANEL_ID,
    label: T('舞台总控', 'Stage Control'),
    icon: 'sparkles',
    order: 600,
    mount: (container, ctx) => mountPanel(container, ctx, {
      director,
      host,
      evaluator,
      folium,
      settings,
    }),
  });

  const command = (id, zh, en, run, keywords = []) => folium.registries.commands.register({
    id,
    label: T(zh, en),
    keywords: ['舞台总控', '舞台', '总控', '花笺', 'ai', '导演', 'stage', 'director', ...keywords],
    run,
  });
  command('decide', '舞台总控：为这首歌决策', 'Stage Control: decide this song', () => director.decideNow());
  command('lock', '舞台总控：锁定 / 取消锁定这首歌的模式 📌', 'Stage Control: lock / unlock this song 📌', () => director.toggleLockCurrent(), ['锁定', 'lock']);
  command('like', '舞台总控：这个模式合适 👍', 'Stage Control: this fits 👍', () => director.feedback('up'), ['喜欢', '合适']);
  command('dislike', '舞台总控：不合适，换一个 👎', 'Stage Control: does not fit, pick another 👎', () => director.feedback('down'), ['不喜欢', '换']);
  command('redecide', '舞台总控：重新挑选模式', 'Stage Control: pick again', () => director.decideNow({ force: true }), ['重新']);
  command('rebrief', '舞台总控：重新理解整首歌', 'Stage Control: re-analyse the song', () => director.decideNow({ force: true, rebrief: true }), ['重新', '分析']);
  command('test', '舞台总控：测试连接', 'Stage Control: test connection', async () => {
    const report = await director.testConnection();
    if (report.chatError) return `连接失败：${report.chatError}`;
    if (!report.chat) return report.modelsError ? `获取模型失败：${report.modelsError}` : `连接正常，可用模型 ${report.models?.length ?? 0} 个，请在设置里填模型名`;
    return `连接正常：${report.chat.ms} ms${report.chat.thought ? '，但模型在“思考”，建议换一种关闭思考的方式' : ''}`;
  }, ['测试', '连接']);

  let evalCommand = null;
  const syncEvalCommand = () => {
    if (settings().devTools && !evalCommand) {
      evalCommand = command('evaluate', '舞台总控：运行评测集', 'Stage Control: run the evaluation set', () => evaluator.evaluate(), ['评测', 'eval']);
    } else if (!settings().devTools && evalCommand) {
      evalCommand.unregister();
      evalCommand = null;
    }
  };
  syncEvalCommand();

  command('restore', '舞台总控：恢复原来的设置', 'Stage Control: restore my settings', () => director.restoreSnapshot(), ['恢复', '还原']);
  command('open', '舞台总控：打开面板', 'Stage Control: open panel', () => {
    folium.ui.openPlayerPanel(PANEL_ID);
    return '已打开';
  }, ['面板']);

  director.start().catch((error) => folium.log.warn('启动时处理当前歌曲出错', { message: String(error?.message ?? error) }));
  return () => director.stop();
}
