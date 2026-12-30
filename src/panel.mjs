// Player panel tab ("舞台总控") — v2.0.1 plain-language UI & Casting Room.
//   - Zero-drop click architecture: completely eliminates `ctx.every(1000)` polling;
//     driven by `director.onRender` + `computeRenderSignature` diffing + module-level
//     shared light poller active only during transient phases + pointer-hold deferral
//     with a 2000 ms automatic release guard.
//   - Plain-language UX: human-readable badges (`记忆命中` / `防撞车，临时换了个同风格` /
//     `📌 已锁定`, `宁静/正常/狂热`, `已听过校准/听歌感知中/按歌词预判`), single lock toggle,
//     and a default-collapsed "选角室 · 模组偏好" drawer.

import { PROFILES } from './profiles.mjs';
import { BEAT_EFFECTS } from './params.mjs';
import { describeItem } from './taste.mjs';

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
export const computeRenderSignature = (state, extra = {}) => {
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

export const mountPanel = (container, ctx, arg3, arg4 = null) => {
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
