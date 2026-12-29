# AI 歌词动画导演 Plus 2.0（听感双核版）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将「AI 歌词动画导演 Plus」从 `v1.1.0` 全面重构升级至 `v2.0.0`（听感双核版），修复 Folium 2.x 必炸兼容 Bug 与三大真机体验痛点，全量覆盖 20 个官方内置模式与社区全部第三方模组，引入动静×悲喜双轴硬护栏、1 主 1 备记忆防连撞、Folium 2.1 全局动效强度联动、双层真实音频感知校准以及极简大白话「选角室」面板。

**Architecture:** 保留 `src/*.mjs` 零外部依赖模块化架构 + `node dev/build.mjs` 单文件无压缩打包输出 `lyric-ai-director-plus/client.mjs`。新增三个高内聚核心模块：`src/mode-catalog.mjs`（四层画像与第三方模组目录）、`src/audio-probe.mjs`（前瞻 `folium.analysis` + `stageLayers` 实时音频能量探针与矛盾检测）、`src/import.mjs`（`pickFile` 旧数据只补缺合并）。改造 `host-adapter.mjs` / `params.mjs` 全面转由宿主 `listModes()` 动态 schema 驱动，改造 `ranker.mjs` / `prompts.mjs` / `director.mjs` / `panel.mjs` 落实硬护栏、防连撞、解耦等待锁与零吞点击重绘。

**Tech Stack:** Vanilla ES Modules (`src/*.mjs`), Node.js (`assert/strict` 单元测试 + 自定义单文件打包器 `dev/build.mjs`), Folium 2.1 Client API (`mods/folium.d.ts`), Browser HTML Harness (`dev/harness-plus.html`).

**Spec:** `D:\folia protype shit\docs\superpowers\specs\2026-12-29-ai-director-plus-2.0-design.md`

---

## Global Constraints

- **模组身份与清单契约**：保持 `id: "lyric-ai-director-plus"` 不变；`lyric-ai-director-plus/mod.json` 必须为 `"folium": 2`、`"version": "2.0.0"`、`"folia": ">=0.8.0"`、`"contexts": ["main"]`、`"secrets": ["apiKey"]`。
- **精确 7 项公开权限（零 `internals`）**：`["filesystem.data", "net.fetch", "visualizer.mode", "visualizer.tuning", "visualizer.beatEffects", "visualizer.animationIntensity", "stageLayers"]`。严禁申请 `visualizer.background`、`theme.write`、`visualizer.scene` 或 `equalizer.control`。
- **版本门禁**：所有 Folium 版本判断必须使用 `major >= 2 || (major === 1 && minor >= 8)`，绝不可仅判 `minor >= 8`；对 `setAnimationIntensity`、`folium.ui.pickFile`、`folium.analysis` 做运行时存在性探测与优雅降级。
- **存储硬上限 `1 MB`**：`MAX_SONGS = 450`；移除冗余 `entry.d.top`；音频指纹 `a: { e, b, d, p, ph }` ≤ 60 B；第三方模组画像缓存上限 100 条；仅做按需懒快照（Lazy Snapshot）；`safeSet` 支持最多 3 轮删最旧 1/4 歌曲循环淘汰。
- **构建与发布规范**：零 npm 运行时依赖；严格遵守 `dev/build.mjs` 单文件打包语法约束（单行 `import` 与 `export const`，或同步扩展打包器并保持输出无压缩可读）；`lyric-ai-director-plus/` 目录发布时仅含 `LICENSE`、`client.mjs`、`mod.json`、`preview.jpg`。
- **限流与独立维度让步**：`setMode` / `setTuning` / `setBeatEffects` / `setAnimationIntensity` 写入前均先 diff 跳过无变化调用；`userOverrodeMode` 与 `userOverrodeIntensity` 独立让步；绝不修改 `smartBeat` 总开关。
- **UX 极简大白话红线**：面板严禁暴露内部术语（如软/硬锁、向量、分位值、冷却权重）；当前卡仅显示动效强度标签、人话听感徽章（`已听过校准`/`听歌感知中`/`按歌词预判`）与单一「📌 锁定这首歌 / 🔓 取消锁定」按钮；选角室默认折叠。

## Review Focus

以下 5 类隐蔽边缘失效模式最容易在真机咬伤用户，已逐一绑定至对应任务的必跑测试中：
1. **Folium 2.0/2.1 版本号被旧判据拒载**：`host.folium = { major: 2, minor: 0 }` 时 `isVisualizerReady()` 必须返回 `true` 且完整放行读写（→ 绑定 **Task 1** 测试）。
2. **用户屏蔽过多导致双轴硬护栏候选枯竭**：全部非静态/非欢快模式被用户禁用时，打分器不得返回空数组或崩溃，必须按「先放宽情绪、最后放宽能量」有序回退并标注原因（→ 绑定 **Task 4** 测试）。
3. **带 `parts` 分部强度的鼓点效果读写与懒快照还原**：宿主 `beatEffects` 含非空 `parts` 时，只读写 `parts` 映射且忽略无效 part key，懒快照与 `restore()` 精确写回原 `parts` 而不写无用 `strength`（→ 绑定 **Task 1** 测试）。
4. **连续快点「换成」竞态 & `pointerup` 被宿主吞掉冻死面板**：1 秒内连切 3 个模式时前两次延迟返回的后台调参必须被 `manualTuneEpoch` 静默丢弃；指针按下超过 2000ms 未收到 `pointerup` 时面板必须自动解锁重绘（→ 绑定 **Task 7 & Task 8** 测试）。
5. **撞 `1 MB` 存储限额循环淘汰 & 畸形/死模式旧数据导入**：`storage.set` 抛超限错时自动删最旧 1/4 歌曲重试最多 3 轮且保全 `taste`/`casting`/`snapshot`；导入含已卸载模式或损坏 JSON 的旧文件时只补缺合并、剔除死模式且永不抛未捕获异常（→ 绑定 **Task 2 & Task 7** 测试）。

---

## File Map

- **Modify**: `lyric-ai-director-plus/mod.json` — 升级 Folium 2 契约、版本号 `2.0.0`、7 项公开权限、`contexts` 与 `secrets`。
- **Modify**: `src/host-adapter.mjs` — 修复 `major >= 2` 校验，动态 `listModes()` 透传 `tuning`/`beatEffects`（含 `parts`），新增 `animationIntensity` 读写/监听，改为按需懒快照（Lazy Snapshot）。
- **Modify**: `src/params.mjs` — 改为“宿主动态 schema 权威 + 静态中文解释与 `PARAM_GATES`/`EFFECT_GATES` 增强”双层架构，支持 `parts` 清洗与提示词生成，移除废弃 `setter`/`tuningKeyOf`。
- **Modify**: `src/store.mjs` — `MAX_SONGS=450`，去 `entry.d.top`，新增 `casting` / `modeProfiles`（≤100）/ `recentModes`（≤4）/ `a` 音频指纹 / `locked` / `recal` 支持，实现 3 轮循环淘汰 `safeSet`。
- **Modify**: `src/profiles.mjs` — 补齐 5 个新内置模式（`machi`/`nebbia`/`metaphor`/`tune`/`miro`，合计 20 个），全量补齐 `pace`/`valence` 双轴标签，升 `PROFILE_VERSION = 4`。
- **Create**: `src/mode-catalog.mjs` — 15+ 社区热门第三方模组手写画像（精修花笺 `mod:huajian:stage` v2.0.2）+ 四层画像解析（选角室覆盖 > 内置/精选 > AI 缓存 > 中性骨架 `-0.12`）+ 批量 AI 认知 Prompt 与规范化。
- **Modify**: `src/ranker.mjs` — 新增 `inferSongAxes(brief, audio)`、双轴硬护栏（含枯竭降级链）、近期冷却惩罚 `[-0.45, -0.22, -0.10, -0.04]`、选角室偏好/屏蔽/内置与模组倾向加权、Top 4 多样化保底。
- **Modify**: `src/song-context.mjs` — 兼容 `folium.lyrics.isPureMusicText` 与音频特征摘要注入。
- **Modify**: `src/llm.mjs` — 补齐 `reasoning_effort: 'none'` 兼容降级与可取消请求 `signal` 支持。
- **Modify**: `src/prompts.mjs` — Step 1 增加 `pace`/`valence` 输出；Step 2 全面解耦静态 `PROFILES`，一次产出 `mode`/`params`/`beatEffects`/`animationIntensity`/`altMode`/`altParams`/`reason`/`confidence`；支持动态 `tuning`/`beatEffects`（含 `parts`）描述。
- **Create**: `src/audio-probe.mjs` — Layer 1 前瞻零权限读取 `folium.analysis` + Layer 2 `stageLayers` 100ms 节流隐形音频能量采样（按歌曲键聚合防重挂清零）、紧凑指纹生成与“丧词炸曲”能量矛盾判定。
- **Create**: `src/import.mjs` — 通过 `folium.ui.pickFile` + `fetch(picked.url)`（降级 `<input type="file">`）解析 `song:*` 与 `decisions:*` 旧数据，只补缺合并并剔除已卸载死模式。
- **Modify**: `src/director.mjs` — 重构主状态机：行边界 `isSafeMoment` + 8s 超时 `applyWhenSafe` + `applyToken` 锁解耦；极简三态熟歌防连撞路由（`locked` / 首选 / `altMode + altParams`）；独立维度让步；即时「换成」+ `manualTuneEpoch` 后台可取消调参；`describeMods` 后台静默异步批量认知；听后自动标记 `recal` 与音频校准重跑 Step 2。
- **Modify**: `src/panel.mjs` — 移除 `ctx.every(1000)`，改事件驱动 + 共享轻定时器 + `renderSignature` diff + 指针按住延迟重绘（2s 兜底）；极简大白话当前卡 + 默认折叠「选角室 · 模组偏好」+ 导入旧数据按钮。
- **Modify**: `src/client.mjs` — 修复 `major >= 2` 版本门禁，注册新增设置项（动效强度联动、音频感知、认识新模组、选角策略）、`stageLayers` 隐形探针、双事件监听与 `folium.secrets` 绑定。
- **Modify**: `dev/build.mjs` — 将 `mode-catalog.mjs`、`audio-probe.mjs`、`import.mjs` 纳入打包依赖序，保持单文件无压缩输出。
- **Modify**: `dev/unit.mjs` & `dev/harness-plus.html` — 升级全套单测与 Folium 2.1 模拟宿主端到端回归测试。

---

### Task 1: Folium 2 契约、动态宿主适配层与懒快照

**Files:**
- Modify: `lyric-ai-director-plus/mod.json`
- Modify: `src/host-adapter.mjs`
- Modify: `src/params.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Produces (`src/host-adapter.mjs`):
  - `export const isHostSupported = (folium) => boolean`（`major >= 2 || (major === 1 && minor >= 8)`）
  - `export const createHostAdapter = (folium) => ({ available, capabilities, listModes, getMode, setMode, getParams, setParams, listBeatEffects, getBeatEffects, setBeatEffects, getAnimationIntensity, setAnimationIntensity, snapshot, ensureLazySnapshot, restore, onModeChanged, onAnimationIntensityChanged })`
- Produces (`src/params.mjs`):
  - `export const buildDynamicSchema = (modeInfo) => ({ tuning, beatEffects })`
  - `export const sanitizeParams = (mode, rawParams, hostTuningSchema) => Record<string, number|boolean|string>`
  - `export const sanitizeEffects = (mode, rawEffects, hostBeatEffects) => Record<string, { on?: boolean, strength?: number, parts?: Record<string, number> }>`
  - `export const paramSpecLine = (mode, hostTuningSchema) => string`
  - `export const effectSpecLines = (mode, hostBeatEffects) => string`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 1 失败测试**

在 `dev/unit.mjs` 中新增以下 4 组测试断言（覆盖 Review Focus #1 和 #3）：
```js
// 1) Folium 2.0/2.1 版本兼容（Review Focus #1）
assert.equal(isHostSupported({ host: { folium: { major: 2, minor: 0 } }, visualizer: {} }), true);
assert.equal(isHostSupported({ host: { folium: { major: 1, minor: 8 } }, visualizer: {} }), true);
assert.equal(isHostSupported({ host: { folium: { major: 1, minor: 7 } }, visualizer: {} }), false);

// 2) 动态 tuning schema 透传新内置模式 & 第三方空参跳过
const dynamicSchema = {
  snowNight: { type: 'boolean', defaultValue: false },
  themeColorMix: { type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 0.5 },
  behind: { type: 'choice', options: ['street', 'station'], defaultValue: 'street' },
};
assert.deepEqual(
  sanitizeParams('miro', { snowNight: true, themeColorMix: 1.8, behind: 'station', ghost: 99 }, dynamicSchema),
  { snowNight: true, themeColorMix: 1, behind: 'station' }
);
assert.deepEqual(sanitizeParams('mod:huajian:stage', { any: 1 }, {}), {});

// 3) 动态 beatEffects 支持 parts 分部强度并过滤无效 part key（Review Focus #3）
const hostFx = [{
  id: 'machi.glow', mode: 'machi', label: '街灯脉动', source: 'drums',
  parts: [{ key: 'lamp', label: '路灯' }, { key: 'sign', label: '招牌' }],
}];
assert.deepEqual(
  sanitizeEffects('machi', { 'machi.glow': { on: true, strength: 1.5, parts: { lamp: 2.5, bad: 1 } } }, hostFx),
  { 'machi.glow': { on: true, parts: { lamp: 2 } } }
);

// 4) 懒快照与 animationIntensity 写入 diff 跳过无变化调用
// Mock folium.visualizer，验证 setAnimationIntensity('normal') 当现状为 'normal' 时写入计数为 0；
// 首次修改 'miro' 与 'calm' 前记录懒快照，restore() 仅写回被改过的键，不遍历未动过的 19 个模式。
```

- [ ] **Step 2: 运行单测确认新断言失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`isHostSupported` 未定义或 `sanitizeParams` 拒绝未收录模式 `miro`）。

- [ ] **Step 3: 升级 `lyric-ai-director-plus/mod.json` 至 Folium 2 契约**

更新 `lyric-ai-director-plus/mod.json`：`"folium": 2`、`"version": "2.0.0"`、`"folia": ">=0.8.0"`、`"contexts": ["main"]`、`"secrets": ["apiKey"]`、`"permissions"` 为 7 项公开权限（不含 `visualizer.background` / `theme.write`）。

- [ ] **Step 4: 重构 `src/params.mjs` 为动态宿主 Schema + 静态增强双层**

- 删除废弃的 `setter` 字段与 `tuningKeyOf` 死代码；
- 保留静态 `MODE_PARAMS`、`PARAM_GATES`、`EFFECT_GATES` 作为内置模式的中文含义与联动依赖增强层；
- 实现 `sanitizeParams(mode, rawParams, hostTuningSchema)`：若传入非空 `hostTuningSchema`，以其全部键和类型（`number` 按 `min/max/step` 夹取与步进、`boolean`、`choice` 校验 `options`）为权威，再叠加静态 `PARAM_GATES`；若 `hostTuningSchema` 为空对象（第三方模组）直接返回 `{}`；
- 实现 `sanitizeEffects(mode, rawEffects, hostBeatEffects)`：以宿主 `hostBeatEffects` 列表为权威，若效果含非空 `parts` 则只清洗 `parts` 中合法 key（夹取 `0..2`）且不输出 `strength`；无 `parts` 时清洗 `strength`（`0..2`）；
- 实现 `paramSpecLine` 与 `effectSpecLines`：动态拼接宿主 schema，优先使用静态中文说明，无静态说明时退回宿主 `label`/选项列表。

- [ ] **Step 5: 重构 `src/host-adapter.mjs` 适配 Folium 2.1 与懒快照**

- 实现 `isHostSupported(folium)` 严格检查 `major >= 2 || (major === 1 && minor >= 8)` 且 `folium.visualizer` 存在；
- 新增 `capabilities()`：探测 `animationIntensity`（`typeof vis.setAnimationIntensity === 'function'`）、`pickFile`（`typeof folium.ui?.pickFile === 'function'`）、`analysis`（`typeof folium.analysis?.getBeats === 'function'`）；
- `setParams(mode, patch)` 改为读取 `infoOf(mode)?.tuning`，按动态 schema 清洗，并与当前 `getTuning(mode)` 逐键 diff，无变化直接跳过不耗限流额度；
- `setBeatEffects(mode, patch)` 支持 `parts` 透传与变更 diff；
- 新增 `getAnimationIntensity()`、`setAnimationIntensity(value)`（校验 `'calm'|'normal'|'chaotic'`，先 diff 同值跳过）与 `onAnimationIntensityChanged(cb)`；
- 实现按需懒快照 `ensureLazySnapshot(store, { mode, tuningMode, fxIds, intensity })`：仅在快照里尚无对应键时抓取一次原值并落盘；`restore(snap)` 仅还原快照中真实记录过的项，保持 `1100ms` 限流间隔。

- [ ] **Step 6: 运行单测确认 Task 1 全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS（原有 + 新增 Task 1 全部断言通过）。

```bash
git add lyric-ai-director-plus/mod.json src/host-adapter.mjs src/params.mjs dev/unit.mjs
git commit -m "feat: upgrade to Folium 2 contract with dynamic tuning/beatEffects and lazy snapshot"
```

---

### Task 2: 存储瘦身、450 首循环淘汰与新数据持久化（`src/store.mjs`）

**Files:**
- Modify: `src/store.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Produces (`src/store.mjs`):
  - `export const MAX_SONGS = 450`
  - `export const MAX_MODE_PROFILES = 100`
  - `export const MAX_RECENT_MODES = 4`
  - `export const createStore = (storage) => ({ get, set, getSong, saveBrief, saveDecision, saveAudio, setLocked, setRecalibrate, getCasting, saveCasting, getModeProfiles, saveModeProfiles, getRecentModes, pushRecentMode, getTaste, saveTaste, getSnapshot, saveSnapshot, clearSnapshot, getStats, addStats, getCompat, saveCompat, clearAllSongs })`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 2 失败测试（含 Review Focus #5 存储超限保护）**

新增测试断言：
```js
// 1) MAX_SONGS === 450，saveDecision 剥离冗余 top 字段
// 2) saveAudio 压缩落盘 a: { e, b, d, p, ph }，单条序列化 < 70 字节
// 3) setLocked(key, true/false) 独立持久化 locked 字段，不覆盖已有首选 mode
// 4) pushRecentMode 最多保留 4 项、头部为最新、支持去重策略（相邻重复折叠）
// 5) safeSet 模拟连续两次抛 'storage quota exceeded'：自动删最旧 1/4 歌曲并重试至成功，
//    同时 taste / casting / snapshot 键毫发无损（Review Focus #5）
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`MAX_SONGS` 仍为 600 或新方法未定义）。

- [ ] **Step 3: 升级 `src/store.mjs`**

- 将 `MAX_SONGS` 调整为 `450`；`saveDecision` 中剔除 `top` 字段，保留 `mode / params / fx / intensity / altMode / altParams / reason / confidence / at`；
- 实现 `saveAudio(key, audioFp)`、`setLocked(key, locked)`、`setRecalibrate(key, flag)`；
- 实现 `getCasting / saveCasting`（结构 `{ strategy: 'balanced'|'builtin'|'mod', prefs: Record<modeId, { status?: 'fav'|'normal'|'ban', note?: string, pace?: string, valence?: string }> }`）；
- 实现 `getModeProfiles / saveModeProfiles`（超出 `MAX_MODE_PROFILES = 100` 按 `at` 淘汰最旧）；
- 实现 `getRecentModes / pushRecentMode(modeId)`（保留最近 4 首）；
- 重构 `safeSet`：捕获存储超限异常后，循环淘汰最旧 1/4 `index` 歌曲（最多重试 3 轮，且绝不删除 `taste`/`casting`/`snapshot`/`compat`/`stats`）。

- [ ] **Step 4: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/store.mjs dev/unit.mjs
git commit -m "feat(store): enforce 450-song budget, casting/audio persistence and multi-round LRU eviction"
```

---

### Task 3: 20 个官方内置模式全覆盖与四层第三方模组画像目录

**Files:**
- Modify: `src/profiles.mjs`
- Create: `src/mode-catalog.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Produces (`src/profiles.mjs`):
  - `export const PROFILE_VERSION = 4`
  - `export const PROFILES`（完整 20 个内置模式，每项含 `pace: 'static'|'medium'|'dynamic'` 与 `valence: 'melancholic'|'neutral'|'upbeat'`）
- Produces (`src/mode-catalog.mjs`):
  - `export const MOD_MODE_PROFILES`（≥15 个精选社区模组画像，含 `mod:huajian:stage` v2.0.2 及 `cinerama`/`vinyl-disc`/`wave-light`/`sweet-lyrics`/`visualizer52hz`/`miside-drop`/`stardrift`/`kotonoha`/`letterpress`/`moonfall`/`sandglint`/`huayu`/`visualizer-kinetic`/`visualizer-motionlab` 等）
  - `export const createModeCatalog = (store) => ({ init, syncLiveModes, profileOf, labelOf, sourceOf, isModMode, listUnprofiledModes, saveGeneratedProfiles, clearGeneratedProfiles, buildDescribePrompt, parseDescribeResponse })`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 3 失败测试**

新增测试断言：
```js
// 1) PROFILES 完整包含全部 20 个官方内置模式（含 machi / nebbia / metaphor / tune / miro）
//    且每一项都带有合法的 pace ('static'|'medium'|'dynamic') 与 valence ('melancholic'|'neutral'|'upbeat')
// 2) 四层画像优先级校验：
//    - 第 1 层：用户选角室覆盖（note + 手动 pace/valence）压倒一切并标记 source === 'custom'
//    - 第 2 层：MOD_MODE_PROFILES 精确 modeId 命中，以及同 modId 兜底命中（source === 'curated'）
//    - 第 3 层：AI 认知缓存命中（当 label 变更时自动判定为过期需重新认识，source === 'ai'）
//    - 第 4 层：未知模组退回中性骨架（penalty === 0.12, pace === 'medium', valence === 'neutral', source === 'unknown'）
// 3) parseDescribeResponse 规范化输出：自动校验/夹取 axes、energy、pace、valence，丢弃畸形项
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`PROFILES` 仅 15 项且缺 `mode-catalog.mjs`）。

- [ ] **Step 3: 升级 `src/profiles.mjs`**

- 升级 `PROFILE_VERSION = 4`；
- 补齐 `machi`（町景，`medium`/`neutral`）、`nebbia`（雾笺，`static`/`melancholic`）、`metaphor`（隐喻，`dynamic`/`neutral`）、`tune`（调谐，`medium`/`upbeat`）、`miro`（米偌，`static`/`melancholic`）的精准五轴、能量、标签、关键词与调参中文说明；
- 为全部 20 个内置模式显式补全 `pace` 与 `valence`（确保 `still`、`monet`、`nebbia`、`miro` 等静谧模式标 `static`，`sonnet`、`diorama`、`metaphor`、`hanabi` 标 `dynamic`，`cappella`、`hanabi`、`tempera`、`tune` 标 `upbeat` 等与真实视觉一致）。

- [ ] **Step 4: 新建 `src/mode-catalog.mjs`**

- 编写 15+ 精选社区热门第三方模组手写画像（重点按花笺 v2.0.2 真实“单曲 1~2 场景专精+书页/手稿/电影光影质感”精修 `mod:huajian:stage`，全部附带 `pace`/`valence`）；
- 实现 `createModeCatalog(store)` 四层合并逻辑（接收 `castingPrefs` 实时覆盖第 1 层）；
- 实现 `listUnprofiledModes()`（返回不在内置/精选表、且无有效未过期 AI 缓存的活模式）与 `buildDescribePrompt(modes)`（传入 `id / label / modId / tuning 选项名`，一次批量要求输出 JSON 含 `host / axes / energy / pace / valence / fit / avoid / keywords`）。

- [ ] **Step 5: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/profiles.mjs src/mode-catalog.mjs dev/unit.mjs
git commit -m "feat(catalog): cover all 20 builtin modes and 4-layer third-party mod catalog"
```

---

### Task 4: 双轴硬护栏、冷却防连撞与选角偏好打分器（`src/ranker.mjs`）

**Files:**
- Modify: `src/ranker.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Consumes: `modeCatalog.profileOf(id)`
- Produces (`src/ranker.mjs`):
  - `export const inferSongAxes = (brief, audioFp) => ({ pace: 'static'|'medium'|'dynamic', valence: 'melancholic'|'neutral'|'upbeat', audioOverrode: boolean })`
  - `export const rankModes = (brief, availableModes, options) => ({ ranked, guardRelaxed, songAxes, banned })`
    - `options`: `{ profileOf, isModMode, recentModes, tasteBiasMap, casting, audioFp, excludeIds }`
    - `ranked`: 按终分降序，每项 `{ id, score, baseScore, guardPenalty, cooldownPenalty, castingBoost, profile }`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 4 失败测试（含 Review Focus #2 硬护栏枯竭降级）**

新增测试断言：
```js
// 1) inferSongAxes：优先使用 brief.pace / brief.valence；无字段老简报从 energy/visual/tags 确定性推导；
//    当 audioFp.ph === 'd' 且 brief.pace === 'static'（丧词炸曲）时，输出 pace === 'dynamic' 且 audioOverrode === true
// 2) 能量硬护栏：songPace === 'dynamic' 时，所有 pace === 'static' 模式（如 monet/nebbia/miro/still）不得出现在 ranked 中
// 3) 情绪硬护栏：songValence === 'melancholic' 时，所有 valence === 'upbeat' 模式（如 cappella/hanabi/dopamine）不得出现在 ranked 中
// 4) 近期冷却防连撞：recentModes = ['sonnet', 'partita', 'fume', 'classic'] 对应施加 -0.45 / -0.22 / -0.10 / -0.04 冷却惩罚，
//    同气质第二名得分反超刚刚播过的第一名
// 5) 选角室权重与屏蔽：status==='ban' 彻底剔除；status==='fav' 加 +0.12；strategy==='mod' 对第三方模组加 +0.08
// 6) 候选枯竭降级（Review Focus #2）：当用户把全部非静态/非欢快模式都 ban 掉只剩 1 个合格模式时，
//    先放宽情绪护栏再放宽能量护栏，保证返回非空 ranked 且 guardRelaxed !== 'none'
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`inferSongAxes` 未定义，旧 `rankModes` 仅读静态 `PROFILES`）。

- [ ] **Step 3: 重构 `src/ranker.mjs`**

- 实现 `inferSongAxes(brief, audioFp)`：
  - 优先采用简报显式 `pace`/`valence`；
  - 缺失时本地确定性推导（`energy.overall >= 0.65 || visual.motion >= 0.65` → `dynamic`，`<= 0.35` → `static`，否则 `medium`；含 `伤感/孤独/离别/暗黑` 且无欢快反差 → `melancholic`，含 `俏皮/庆祝/夏天/青春` → `upbeat`，否则 `neutral`）；
  - 当实测音频 `audioFp?.ph` 存在且与文字推导矛盾时，以实测音频覆盖 `pace` 并设 `audioOverrode = true`；
- 实现双轴硬护栏过滤与降级链（`strict` → `relax-valence` → `relax-both`，只要严格通过数 `< 2` 即触发降级）；
- 应用冷却惩罚 `[-0.45, -0.22, -0.10, -0.04]`、选角室偏好（`fav +0.12`，`ban` 排除，全局策略 `builtin` / `mod` 加 `+0.08`）、用户口味偏置与未知骨架惩罚 `-0.12`；
- 新增辅助挑选 `pickTopCandidates(ranked, recentModes, limit = 4)`：确保送入 Step 2 的 Top 4 中至少有 2 个不在 `recentModes[0..1]` 内。

- [ ] **Step 4: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/ranker.mjs dev/unit.mjs
git commit -m "feat(ranker): add pace/valence hard guardrails, cooldown anti-repeat and casting weights"
```

---

### Task 5: 双步 Prompt 升级（双轴简报 + 主备双方案 + 动效强度）与 LLM/歌词上下文增强

**Files:**
- Modify: `src/prompts.mjs`
- Modify: `src/song-context.mjs`
- Modify: `src/llm.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Consumes: `params.paramSpecLine`, `params.effectSpecLines`, `modeCatalog.profileOf`
- Produces (`src/prompts.mjs`):
  - `export const buildBriefMessages = (songCtx, audioSummary) => Message[]`
  - `export const buildDecideMessages = (brief, candidates, allOthers, opts) => Message[]`
  - `export const buildManualTuneMessages = (brief, modeInfo, profile, opts) => Message[]`
  - `export const parseBrief = (raw) => Brief`（含 `pace`、`valence`）
  - `export const parseDecision = (raw, validModeSet) => ({ mode, params, beatEffects, animationIntensity, altMode, altParams, reason, confidence })`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 5 失败测试**

新增测试断言：
```js
// 1) buildBriefMessages 包含 pace/valence 输出要求，且当 audioSummary 存在时将其注入 user prompt
// 2) buildDecideMessages 接受任意第三方模组（不在静态 PROFILES 中）不抛错，明示「第三方模组无需调参」，
//    并明确提示最近刚用过的模式及要求返回 altMode / altParams / animationIntensity
// 3) parseDecision 拦截模型编造的假 modeId / 假 altMode（不在 validModeSet 时置 null），
//    夹取 animationIntensity 为 'calm'|'normal'|'chaotic'（非法值回退 'normal'），
//    并保证 altMode !== mode
// 4) song-context 识别纯音乐标记 isPureMusicText，llm 支持 reasoning_effort: 'none' 与 AbortSignal 透传
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`profileBlock` 对第三方模组抛错、`parseDecision` 缺 `altMode`/`animationIntensity`）。

- [ ] **Step 3: 升级 `src/prompts.mjs`、`src/song-context.mjs` 与 `src/llm.mjs`**

- `src/prompts.mjs`：
  - Step 1 `BRIEF_SYSTEM` 新增紧凑 `pace`（`static|medium|dynamic`）与 `valence`（`melancholic|neutral|upbeat`，特别提示分辨“丧词高能舞曲”）；
  - Step 2 `DECIDE_SYSTEM`：全面解耦静态 `PROFILES`，直接读取传入候选的 `profile` + 宿主动态 `paramSpecLine` / `effectSpecLines`（含 `parts`）；若 `modeInfo.kind === 'mod'` 且无 `tuning` 则明示“无需调参”；要求单次 JSON 同时产出 `mode / params / beatEffects / animationIntensity / altMode / altParams / reason / confidence`；
  - `parseDecision` 严格校验 `validModeSet` 防幻觉 ID，确保 `altMode !== mode`；
- `src/song-context.mjs`：支持传入 `isPureMusicText` 布尔提示与紧凑音频特征文字摘要；
- `src/llm.mjs`：补齐 `reasoning_effort: 'none'` 选项与 `signal`（`AbortSignal`）取消能力，便于连续点击「换成」时立刻中止前次后台请求。

- [ ] **Step 4: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/prompts.mjs src/song-context.mjs src/llm.mjs dev/unit.mjs
git commit -m "feat(prompts): add dual-axis brief, primary+alt decision, intensity and hallucination guard"
```

---

### Task 6: 双层真实音频感知引擎（`src/audio-probe.mjs`）

**Files:**
- Create: `src/audio-probe.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Produces (`src/audio-probe.mjs`):
  - `export const readHostAnalysis = async (folium, song) => AudioSummary | null`
  - `export const createAudioProbe = (opts) => ({ onSongChange, onFrame, flushIfReady, getLiveStatus, detectContradiction })`
  - `export const summarizeAudioFingerprint = (fp) => string`（给 Prompt 的一行数值摘要）

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 6 失败测试**

新增测试断言：
```js
// 1) readHostAnalysis：无 folium.analysis 时安全返回 null；
//    存在时从 getBeats/getDrums 计算真实 BPM、平均冲击强度并推导 paceHint ('s'|'m'|'d')
// 2) createAudioProbe 隐形采样：
//    - 100ms 节流（高频 60fps onFrame 仅每 100ms 采样 1 次）
//    - 同一 songKey 模拟中途重挂（两次 onMount/重调）累计帧数不清零
//    - 累计满 45 秒（或 ≥50% 曲长）后 flushIfReady 返回紧凑指纹 { e, b, d, p, ph }，序列化 < 60B
// 3) detectContradiction：
//    - 文字简报 pace='static' + 实测 ph='d' → 返回 true（触发听后 recal）
//    - 文字简报 pace='dynamic' + 实测 ph='s' → 返回 true
//    - 一致或中性 'm' → 返回 false
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`src/audio-probe.mjs` 不存在）。

- [ ] **Step 3: 实现 `src/audio-probe.mjs`**

- Layer 1 `readHostAnalysis(folium, song)`：安全检测 `folium?.analysis?.getBeats` 与 `getDrums`，并行 `Promise.allSettled` 读取缓存，绝不抛出错误；计算 BPM（中位 beat 间隔）、低频鼓点冲击均值和节奏密度，换算为统一 `AudioSummary`；
- Layer 2 `createAudioProbe({ enabled, onFingerprintReady })`：
  - 按 `songKey` 维护内存累加器（不绑在单个 stageLayer 实例上，防止模式切换重挂丢数据）；
  - `onFrame(ctx)` 仅当 `enabled()` 为真且距上次采样 `>= 100ms` 时读取 `ctx.audio.getPower()` 与 `ctx.audio.getBands()`（含 `bass`/`low`/`vocal`/`treble`）；
  - 有效采样 ≥ 45 秒或 ≥ 曲长 50% 时输出量化指纹 `{ e, b, d, p, ph }`（2 位小数，约 40 字节）并回调落盘；
- `detectContradiction(briefPace, audioFp)`：精准判定“丧词炸曲”与“燃词静曲”两类强矛盾。

- [ ] **Step 4: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/audio-probe.mjs dev/unit.mjs
git commit -m "feat(audio): add dual-layer audio probe with Folium analysis reader and recalibration detector"
```

---

### Task 7: 导演状态机重构与旧数据导入（`src/director.mjs` + `src/import.mjs`）

**Files:**
- Create: `src/import.mjs`
- Modify: `src/director.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Produces (`src/import.mjs`):
  - `export const parseLegacyData = (rawJson) => ({ songs, taste, modeProfiles, recent, stats }) | null`
  - `export const pickAndReadLegacyFile = async (folium) => ({ ok, raw?, reason? })`
  - `export const mergeLegacyIntoStore = async (store, parsed, liveModeIds) => ({ addedSongs, skippedDead, mergedTaste, mergedProfiles })`
- Produces (`src/director.mjs`):
  - `export const isSafeMoment = (lines, pos) => boolean`
  - `export const createDirector = (deps) => ({ start, stop, decideNow, repickMode, rebriefSong, chooseMode, toggleLockCurrent, feedback, restoreSnapshot, redescribeMods, setCastingPref, setCastingStrategy, importLegacyData, getState, onRender })`

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 7 失败测试（含 Review Focus #4 & #5）**

新增测试断言：
```js
// 1) 行边界 isSafeMoment：句间只有 0.35s 间隙（原 1.5s 判不安全）现在必须返回 true；下句起唱后 0.25s 内返回 true；唱到句中返回 false
// 2) applyWhenSafe 超时兜底与锁解耦：当歌曲一直处于句中时，达到 8000ms（测试注入短超时 120ms）必须强制应用而非死等；
//    等待期间 busy 必须为 null（允许预取和点击其他按钮），新 applyToken 立刻取消旧等待
// 3) 极简三态熟歌防连撞路由：
//    - 未锁定且不撞车 → 用首选 mode
//    - 未锁定但首选 === recentModes[0] → 0 调用滑向 altMode + altParams，状态文案标记防撞车
//    - 已锁定 (locked: true) → 即使撞车也严格保持当前首选 mode
// 4) 即时「换成」+ 连续快切竞态（Review Focus #4）：
//    连续调用 chooseMode('machi') 后 10ms 再调 chooseMode('miro')：两次 setMode 都立刻成功不报 busy；
//    先返回或晚返回的 'machi' 后台调参结果被 manualTuneEpoch 静默丢弃，只有 'miro' 生效
// 5) 独立维度让步：收到 onAnimationIntensityChanged(origin='user') 后，仅跳过本首歌的 setAnimationIntensity，
//    不阻止本首歌的 setMode 与 setParams
// 6) 旧数据导入（Review Focus #5）：parseLegacyData 同时解析 song:* 与 decisions:online:*；
//    mergeLegacyIntoStore 只补缺不覆盖已有记忆，并剔除不在 liveModeIds 中的死模式，畸形 JSON 安全返回 null
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`src/import.mjs` 不存在、旧 `isSafeMoment` 拒绝 0.35s 间隙、旧 `chooseMode` 阻塞）。

- [ ] **Step 3: 新建 `src/import.mjs`**

- 实现 `parseLegacyData(raw)` 完整支持 `song:<source>:<id>`（Plus / `all-mode-director`）与 `decisions:<online?:><source>:<id>`（初代 `lyric-ai-director`）及 `taste`/`modeProfiles`/`recent`/`recentModes`；
- 实现 `pickAndReadLegacyFile(folium)`：优先调用 `folium.ui.pickFile({ accept: 'any' })` 并 `fetch(handle.url)` 读取 JSON 文本，若旧宿主无 `pickFile` 则在浏览器环境下安全回退 `<input type="file">` 读取；
- 实现 `mergeLegacyIntoStore(store, parsed, liveModeIds)`：只补缺合并、过滤已卸载死模式，导入的历史 `entry.u` 按规程设为首选且 `locked: false`。

- [ ] **Step 4: 重构 `src/director.mjs`**

- 放宽 `isSafeMoment(lines, pos)` 为行边界窗口（无时间戳 / 首句前 0.3s / 末句后 / 句末到下句起唱后 0.35s）；
- 重写 `applyWhenSafe`：带 `MAX_WAIT_MS = 8000` 兜底与 `applyToken` 取消令牌，彻底移出全局 `busy` 锁；
- 接入 `modeCatalog` + `ranker` 硬护栏 + `recentModes` 冷却 + 熟歌极简三态防连撞路由（滑向 `altMode + altParams`；若走本地替补则先用懒快照原值防脏参数）；
- 接入 `audioProbe`：决策前先 `readHostAnalysis`，听完落盘指纹；检测到矛盾置 `recal: 1`，下次播放/预取时跳过 Step 1 只重跑 Step 2 校准；
- 拆分 `userOverrodeMode` 与 `userOverrodeIntensity` 双维度让步；
- 重写 `chooseMode(mode)`：立即调用 `host.setMode(mode)` + 更新首选记忆（不自动锁死，`locked` 维持现状），并用递增 `manualTuneEpoch` + `AbortController` 后台异步调参；
- 新增 `toggleLockCurrent()`、`setCastingPref(modeId, patch)`、`setCastingStrategy(strategy)`、`redescribeMods()`、`importLegacyData()`；
- 在启动/检测到新第三方模组且已配置接口时，后台静默异步执行一次 `describeMods` 批量认知，绝不阻塞首首歌。

- [ ] **Step 5: 运行单测确认全绿并提交**

Run: `node dev/unit.mjs`
Expected: PASS。

```bash
git add src/import.mjs src/director.mjs dev/unit.mjs
git commit -m "feat(director): add line-boundary switching, anti-repeat routing, non-blocking swap and legacy import"
```

---

### Task 8: 极简大白话面板、「选角室」、零吞点击重绘与入口/构建更新

**Files:**
- Modify: `src/panel.mjs`
- Modify: `src/client.mjs`
- Modify: `dev/build.mjs`
- Test: `dev/unit.mjs`

**Interfaces:**
- Consumes: `director.getState()`, `director.onRender()`, `director.toggleLockCurrent()`, `director.setCastingPref()`, `director.setCastingStrategy()`, `director.redescribeMods()`, `director.importLegacyData()`
- Produces (`src/panel.mjs`): `export const mountPanel = (root, ctx, director, host) => disposer`（含 `computeRenderSignature` 纯函数导出供单测）

- [ ] **Step 1: 在 `dev/unit.mjs` 编写 Task 8 失败测试（含 Review Focus #4 指针防冻死）**

新增测试断言：
```js
// 1) computeRenderSignature(state) 相同状态返回完全一致签名，状态改变时签名变化
// 2) 模拟 pointerdown 后 500ms 内触发状态更新 → 推迟重绘（DOM 不重建）；
//    pointerup 后立即补刷；若吞掉 pointerup 超过 2000ms → 自动超时释放并恢复重绘（Review Focus #4）
// 3) 面板大白话红线检查：源码与渲染文本不包含 "软锁"、"硬锁"、"altMode"、"recentModes"、"分位"、"冷却权重" 等工程黑话
// 4) client.mjs 启动入口在 { major: 2, minor: 0 } 下正常注册设置、面板与 stageLayers，不触发版本拒载
```

- [ ] **Step 2: 运行单测验证失败**

Run: `node dev/unit.mjs`
Expected: FAIL（`computeRenderSignature` 未定义、`panel.mjs` 仍用 `ctx.every(1000)`）。

- [ ] **Step 3: 重写 `src/panel.mjs`**

- 彻底删除 `ctx.every(1000, render)`；采用 `director.onRender` 驱动 + 模块级共享轻定时器（仅当 `phase` 处于等待/决策态时激活，卸载时立即清理）；
- 引入 `computeRenderSignature(state)`，签名一致零 DOM 重建；监听容器 `pointerdown/pointerup/pointercancel`，按住期间推迟重绘并加 `2000ms` 自动释放兜底；
- **当前歌曲卡（极简清爽）**：
  - 展示模式名（优先宿主 `label`）、极简状态徽章（`记忆命中` / `防撞车，临时换了个同风格` / `📌 已锁定` / `正在选模式…`）、动效强度标签（`宁静` / `正常` / `狂热`）、听感徽章（`已听过校准` / `听歌感知中` / `按歌词预判`）；
  - 放置单一清晰按钮「📌 锁定这首歌」/「🔓 取消锁定」、👍/👎 与本地前 5「换成」按钮；
- **默认折叠的「选角室 · 模组偏好」区块**：
  - 顶部三选一：`平衡混排` / `多用内置` / `多用模组`；
  - 列出全部内置 + 第三方模式，每项提供三态切换 `⭐ 常用 / 普通 / 🚫 不用` 与展开填写「告诉 AI 它适合什么歌」+ 可选动静/情绪标签纠正；
  - 底部提供「让 AI 重新认识新模组」与「导入旧版记忆」按钮。

- [ ] **Step 4: 更新 `src/client.mjs` 与 `dev/build.mjs`**

- `src/client.mjs`：改用 `isHostSupported(folium)` 彻底修复 Folium 2.x 拒载；新增设置项（`adjustIntensity` 默认开、`audioProbe` 默认开、`describeMods` 默认开、`castingStrategy` 默认 `balanced`）；注册 `folium.registries.stageLayers` 零渲染隐形探针（设置关闭时跳过采样）；接线 `onModeChanged` 与 `onAnimationIntensityChanged`；
- `dev/build.mjs`：将 `src/mode-catalog.mjs`、`src/audio-probe.mjs`、`src/import.mjs` 按依赖顺序纳入打包列表，运行构建确认单文件 `lyric-ai-director-plus/client.mjs` 无语法错。

- [ ] **Step 5: 运行单测与构建确认全绿并提交**

Run: `node dev/unit.mjs; node dev/build.mjs; node dev/build.mjs --dev; node dev/build.mjs`
Expected: 单测全绿，发布版与开发版均构建成功，且发布版 `lyric-ai-director-plus/client.mjs` 中不含 `folium.internals` 且不含评测集代码。

```bash
git add src/panel.mjs src/client.mjs dev/build.mjs dev/unit.mjs lyric-ai-director-plus/client.mjs
git commit -m "feat(panel): add zero-drop rendering, plain-language casting room and Folium 2 entry"
```

---

### Task 9: 集成测试 `harness-plus.html` 升级与全套自动化验收

**Files:**
- Modify: `dev/harness-plus.html`
- Test: `dev/unit.mjs` + Node 端到端冒烟验收脚本（覆盖打包后的 `lyric-ai-director-plus/client.mjs`）

**Interfaces:**
- 验证打包后真实产物 `lyric-ai-director-plus/client.mjs` 在模拟 Folium 2.1 宿主下的全生命周期端到端行为。

- [ ] **Step 1: 升级 `dev/harness-plus.html` 模拟宿主至 Folium 2.1**

- Mock 宿主版本号升级为 `{ major: 2, minor: 1 }`，内置 20 个模式 + 3 个第三方模组（含 `mod:huajian:stage`、未知新模组 `mod:neon-rain:stage`），包含带 `parts` 的鼓点效果、`setAnimationIntensity`、`stageLayers` 模拟音频帧注入、`folium.analysis` 模拟与 `pickFile` 模拟；
- 补充端到端场景用例：连播 3 首同风格熟歌不连撞、丧词炸曲听后校准、高动感禁入静态池、悲伤歌禁入欢快池、连点 3 次「换成」不锁死、单曲锁定与解锁、选角室屏蔽/偏爱即时生效、旧数据 `pickFile` 导入、懒快照 `restore`。

- [ ] **Step 2: 编写打包产物端到端 Node 冒烟验收并执行全量验证**

Run:
1. `node dev/unit.mjs`
2. `node dev/build.mjs`
3. 验证 `lyric-ai-director-plus/` 目录文件清单仅有 `LICENSE`、`client.mjs`、`mod.json`、`preview.jpg`；验证 `client.mjs` 零 `folium.internals`、无语法错误（`node --check lyric-ai-director-plus/client.mjs`）、`mod.json` 合法 JSON 且权限准确为 7 项。

Expected: 全部测试 100% PASS，无警告无报错。

- [ ] **Step 3: 最终清理提交并汇总工程交付报告**

```bash
git add dev/harness-plus.html lyric-ai-director-plus/client.mjs
git commit -m "test: upgrade Folium 2.1 harness and verify 2.0 end-to-end bundle"
```

---

## Phase 2（工程完成后接棒：四模型大项目闭环）

1. **独立只读代码盲审（`Gemini Carbon High`）**：在独立只读 Worker 上对照 Spec 与 5 项 Review Focus 盲审整个分支改动与打包产物，查出隐患原路发回原 Carbon High 热修。
2. **全新 2.0 门面与真机视觉审片（`Gemini Neon XHigh`）**：
   - 设计并生成/精修全新 `1280×720` `lyric-ai-director-plus/preview.jpg`（彻底切割旧封面）；
   - 重写 `lyric-ai-director-plus/mod.json` description、`README.md` 与社区更新提交说明；
   - 在本机 Folia `0.8.4` 实机验收面板视觉质感与功能后，由 Fun 拍板打 `v2.0.0` tag 并提交 `folium-compound` 模组更新。
