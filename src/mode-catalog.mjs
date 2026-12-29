// Four-layer mode catalog covering all 20 builtin modes and arbitrary installed
// third-party community visualizer mods:
//   Layer 1 (`custom`)  : User Casting Room override (note / manual pace / valence)
//   Layer 2 (`builtin` / `curated`) : Official PROFILES + hand-crafted MOD_MODE_PROFILES
//   Layer 3 (`ai`)      : LLM auto-recognized third-party profile cache (invalidated on label change)
//   Layer 4 (`unknown`) : Conservative neutral skeleton (0.5 axes, medium/neutral, -0.12 penalty)

import { PROFILES, TAGS } from './profiles.mjs';

const VALID_PACES = ['static', 'medium', 'dynamic'];
const VALID_VALENCES = ['melancholic', 'neutral', 'upbeat'];
const AXES = ['motion', 'density', 'warmth', 'space', 'story'];
const UNKNOWN_PENALTY = 0.12;

const clamp01 = (v, fallback = 0.5) => {
  const num = Number(v);
  return Number.isFinite(num) ? Math.round(Math.min(1, Math.max(0, num)) * 100) / 100 : fallback;
};

export const extractModId = (modeId) => /^mod:([^:]+):/.exec(String(modeId ?? ''))?.[1] ?? null;

/** Hand-crafted profiles for 17 popular Folia community lyric visualizer mods. */
export const MOD_MODE_PROFILES = {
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

export const DESCRIBE_MODS_SYSTEM = [
  '你是歌词舞台视觉分析师。用户安装了一批第三方歌词动画模组，请根据每个模式的 id、显示名称、所属模组名以及可调选项名，推断它的视觉风格画像。',
  `fit 和 avoid 中的标签只能从以下词表里挑选（每项 0~5 个）：${TAGS.join('、')}`,
  'pace 只能是 "static"（静态低频，如信纸/海报/雨窗）、"medium"（中速叙事）、"dynamic"（高频强动感，如快切/粒子穿梭/蹦迪）。',
  'valence 只能是 "melancholic"（忧郁克制/冷寂）、"neutral"（中性百搭）、"upbeat"（欢快甜美/派对庆典）。',
  '只输出一个 JSON 对象，不要任何解释文字：',
  '{ "profiles": { "模式id": { "host": "不超过 40 字画面描述", "axes": { "motion": 0~1, "density": 0~1, "warmth": 0~1, "space": 0~1, "story": 0~1 }, "energy": [下限0~1, 上限0~1], "pace": "static|medium|dynamic", "valence": "melancholic|neutral|upbeat", "fit": ["标签"], "avoid": ["标签"], "keywords": ["0~5个具象词"] } } }',
].join('\n');

export const createModeCatalog = (store = null) => {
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
