// 花笺出品 · AI 歌词舞台总控 2.0（听感双核版）— Folium 2 client entry point.
// Wires settings, live audio perception `stageLayers`, dual visualizer events,
// player panel tab, and commands to the dual-core director.

import { isHostSupported, createHostAdapter } from './host-adapter.mjs';
import { createStore } from './store.mjs';
import { createDirector } from './director.mjs';
import { createEvaluator } from './evaluate.mjs';
import { mountPanel } from './panel.mjs';
import { PROVIDERS } from './providers.mjs';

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
