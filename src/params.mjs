// Dynamic host schema + static Chinese semantic enrichment for builtin modes.
// Folia's `folium.visualizer.listModes()` is the sole runtime authority for
// writable tuning keys, ranges/choices, and beat effects (including `parts`).
// Static tables below enrich builtin knobs with Chinese explanations and switch
// dependency gates (`PARAM_GATES` / `EFFECT_GATES`).

export const MODE_PARAMS = {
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

export const PARAM_GATES = {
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

export const EFFECT_GATES = {
  tempera: { depthOfField: 'tempera.inkFlash', depthPan: 'tempera.inkFlash', glyphDepth: 'tempera.inkFlash' },
};

export const BEAT_EFFECTS = {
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

export const EFFECT_DEFAULT = { on: true, strength: 1 };

export const buildDynamicSchema = (modeInfo) => ({
  tuning: modeInfo?.tuning && typeof modeInfo.tuning === 'object' ? modeInfo.tuning : {},
  beatEffects: Array.isArray(modeInfo?.beatEffects) ? modeInfo.beatEffects : [],
});

export const gatesFor = (mode, key) => {
  const raw = PARAM_GATES[mode]?.[key];
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
};

export const gateSatisfied = (tuning, gate) => {
  if (!tuning) return true;
  const value = tuning[gate.key];
  if (gate.not !== undefined) return value !== gate.not;
  return value === gate.mustBe;
};

export const isInertValue = (param, value) => {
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
export const sanitizeParams = (mode, rawParams, hostTuningSchema = undefined) => {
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
export const sanitizeEffects = (mode, rawEffects, hostBeatEffects = []) => {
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
export const paramSpecLine = (mode, hostTuningSchema = null) => {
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
export const effectSpecLines = (mode, hostBeatEffects = []) => {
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
