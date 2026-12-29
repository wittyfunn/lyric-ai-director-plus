# AI 歌词动画导演 Plus 2.0 设计规格书（听感双核版）

> 日期：2026-12-29  
> 项目仓库：`D:\folia protype shit`（线上 `wittyfunn/lyric-ai-director-plus`，模组 ID 保持 `lyric-ai-director-plus`）  
> 目标版本：`v2.0.0`（面向 Folia `>=0.8.0` / Folium 2.x 正式发布）  
> 状态：已过独立架构评审（Builder Check），待作者最终审定（审批后进入实施计划编写）

---

## 1. 意图与背景（Intent & Why）

「AI 歌词动画导演 Plus」`v1.1.0` 发布于 2026-11-08，停留在 Folium 1.8 与 15 个内置模式阶段。随着 Folia 推进到 `0.8.x`（Folium 2.x），社区发生两处根本变化：
1. **严重兼容性隐患**：`v1.1.0` 在入口与适配层仅判断 `folium.host.folium.minor < 8`，未判断 `major >= 2`，在 Folium `2.0/2.1/2.2` 下会直接拒载失效；
2. **生态暴涨与竞品抄袭**：Folia 内置模式已增至 **20 个**（原 15 个 + 新增 `machi` 町景、`nebbia` 雾笺、`metaphor` 隐喻、`tune` 调谐、`miro` 米偌），社区第三方歌词动画模组已突破 90 个（含作者自研的「花笺 2.0.2」）。衍生竞品 `all-mode-director v1.0.1` 沿用本模组 `1.1.0` 单文件产物与原封面/文案，加上了第三方模组调度与三项真机体验修复。

2.0 的核心目的不是被动打补丁，而是借 Folium 2.1 新能力与真实听感数据，在保留本仓库清晰模块化架构与 42 首评测集的基础上，打造**代差级体验**——真正解决用户日常听歌时最直观的爽点与痛点。

---

## 2. 目标、非目标与绝对反目标

### 2.1 核心目标（Goals）
1. **一歌一景、绝不连撞**：日常连续播放（包括命中历史记忆的熟歌单）时，每切一首歌都能自然切到不同的歌词动画模式，不再连着数首死磕同一模式。
2. **动静与悲喜严丝合缝**：高能动感歌曲必进动感池并拉高动效强度，悲伤克制歌曲必进静谧/叙事池并沉静克制；通过“真实音频感知 + 听后校准”治好“丧词炸曲”纯文本误判。
3. **100% 囊括并超越竞品全部能力**：全量覆盖 **20 个官方内置模式** + 任意已装第三方歌词模组、宿主动态 `tuning` 与 `beatEffects`（含 `parts` 分部强度）schema、防幻觉 ID 拦截、行边界安全切歌与超时兜底、零吞点击面板重绘、即时「换成」后台调参、`pickFile` 旧数据补缺迁移。
4. **选角室可控性**：装了十几个甚至几十个模组时，用户能随时偏爱、屏蔽或用一句话告诉 AI 某个第三方模组适合什么歌，彻底终结盲猜。
5. **全新 2.0 品牌门面**：独立重制高质感 `1280×720` 新封面图 `preview.jpg`、焕新播放页右侧面板排版与全新品牌文案，彻底与旧图及竞品切割。

### 2.2 非目标（Non-goals）
- **不联动背景与主题**：不申请 `visualizer.background`、`theme.write`、`visualizer.scene` 或 `equalizer.control`，绝不擅自改动用户的壁纸、流光背景或均衡器。
- **不做独立全屏工坊页与歌单批处理**：不注册 `homeTabs`，不做整张歌单后台批量预热（留作 2.1 规划）。
- **不改智能动感总开关**：`smartBeat`（`off/cached/on`）永远由用户自己控制，模组只读写各模式下的鼓点子效果。
- **不引入句中硬切与副歌动态改参**：避免 WebGL 重型模式播放中途掉帧卡顿，所有写入仍在安全时刻完成。

### 2.3 绝对反目标（Anti-goals —— 即使代码跑通也算产品失败）
1. 连续 2～3 首及以上停留在同一个歌词动画模式（用户主动锁定单曲除外）；
2. 能量严重错配：动感炸裂/强鼓点歌切入静态慢节奏模式；
3. 情绪严重错配：悲伤克制歌切入欢快甜腻/蹦迪表演模式；
4. 面板整首卡死在「等歌词空隙」不切、点击按钮因定时重绘丢失、或点一次「换成」就锁死半分钟无法再换；
5. 触碰宿主 `1 MB` `folium.storage` 硬上限导致记忆或口味数据丢失；
6. **界面与交互晦涩绕脑（UX 极简红线）**：禁止向用户暴露复杂术语（如软锁/硬锁/向量/分位值/冷却权重等），面板状态与按钮必须大白话三秒看懂，高级选角池默认折叠不打扰日常听歌。

---

## 3. 硬约束与宿主契约（Constraints）

### 3.1 清单与权限（Folium 2 契约）
- 保持 `id: "lyric-ai-director-plus"` 不变，确保 `1.1.0` 老用户无缝原地升级、记忆与密钥零丢失。
- `lyric-ai-director-plus/mod.json` 升级字段：
  - `"folium": 2`
  - `"version": "2.0.0"`
  - `"folia": ">=0.8.0"`
  - `"contexts": ["main"]`（明确仅在主播放窗激活，不侵入导出窗）
  - `"secrets": ["apiKey"]`
  - `"permissions"`（全部 7 项均为 `foliumShared.json` 2.1 正式公开权限，零 `internals`）：
    1. `filesystem.data`
    2. `net.fetch`
    3. `visualizer.mode`
    4. `visualizer.tuning`
    5. `visualizer.beatEffects`
    6. `visualizer.animationIntensity`
    7. `stageLayers`
- **版本与能力探测规则**：
  - 基础 `folium.visualizer` 可用判断改为 `major >= 2 || (major === 1 && minor >= 8)`；
  - `setAnimationIntensity`、`folium.ui.pickFile` 与 `folium.analysis`（Folium 2.5+ 免权限只读）均做方法存在性探测，不可用时优雅降级、不抛错。

### 3.2 构建与发布包约束
- 沿用 `src/*.mjs` 模块化源码 + `node dev/build.mjs` 单文件打包输出 `lyric-ai-director-plus/client.mjs`（未压缩可读，通过社区审查）；发布目录 `lyric-ai-director-plus/` 仅包含 `LICENSE`、`client.mjs`、`mod.json`、`preview.jpg` 四个文件。
- 维持零运行时外部 npm 依赖，保留 `dev/unit.mjs`、集成测试 `dev/harness-plus.html` 与开发版评测集（`--dev` 打入，发布版彻底裁剪）。

### 3.3 存储容量红线（`1 MB` = `1,048,576 B`）
- 单曲记忆移除冗余字段 `entry.d.top`（面板直接调用 `ranker` 实时重算，立省 ~120 B/首）；
- 单曲音频指纹极限压缩为约 35–50 字节紧凑对象（`a: { e, b, d, p, ph }`）；
- 歌曲 LRU 上限从 `600` 下调为 **`450`** 首，为第三方模组画像缓存（上限 100 个模式）、选角室偏好与双备选字段留足余量；
- **按需懒快照（Lazy Snapshot）**：不再启动时全量抓取所有模式的 tuning，改为「仅在本模组首次改写某个模式/动效强度/鼓点前，抓取该项的原始值并落盘」。「恢复原来的设置」只需写回实际被改过的项，兼顾体积与 1.1s 限流耗时；
- `safeSet` 遇到超限报错时，执行循环淘汰（每次删最旧 1/4 歌曲，最多重试 3 轮）而非只重试 1 次。

### 3.4 限流、让步与成本隐私约束
- Folia 对 `setMode` / `setTuning` / `setBeatEffects` / `setAnimationIntensity` 各有独立限流（1 次/秒、20 次/分钟），且写入相同值不计次数；写入前均做变更 diff 跳过无变化调用。
- **按维度独立让步（工程决定）**：监听 `visualizer.modeChanged` 与 `visualizer.animationIntensityChanged` 的 `origin` 并拆分为独立标志（`userOverrodeMode` 与 `userOverrodeIntensity`）。用户仅手动调动效强度时，导演只停止覆盖本首歌的 `animationIntensity`，依然正常执行歌词模式与参数决策；仅 `origin.kind === 'user'` 的模式切换记入 `taste.mjs` 口味学习（不把动效强度混入模式口味表以免稀释样本）。
- **零额外调用通胀**：每首新歌仍维持 2 次 LLM 调用（Step 1 简报 + Step 2 一次同时产出主选、备选、参数、鼓点、动效强度）；未知第三方模组按批首次认知后持久缓存；隐私口径与 1.1.0 一致（仅发元数据、歌词与音频数值特征摘要到用户自配接口，绝不上传音频）。

---

## 4. 架构路线比选（Approaches）

在正式设计前，我们对比了三条可行架构路线：

| 路线 | 核心做法 | 优势 | 权衡 / 局限 |
|---|---|---|---|
| **路线 1：精准稳健版** | 双轴硬护栏 + 1 主 1 备防连撞 + 选角室 + 动效强度 + 竞品全部功能，纯文本最小权限（不申请 `stageLayers`） | 权限最克制、代码最精简、过审阻力最小 | 遇到“丧词炸曲”且模型不认识的冷门歌，纯文字仍易低估动感 |
| **路线 2：听感双核版（已选定）** | 路线 1 全部能力 + **双层音频感知**（前瞻零权限直读 `folium.analysis` + 可选 `stageLayers` 轻量实时音频能量探针与听后自动校准） | 直接根治“动感歌切静态”的纯文本盲区，兼顾轻量与代差级护城河 | 仅多申请 1 个公开权限 `stageLayers` 与 1 个音频探针模块，工作量增加约 15% |
| **路线 3：极客工坊版** | 路线 2 全部能力 + 独立全屏 `homeTabs` 管理大盘与整张歌单后台批量预热 | 管理界面最炫、可玩性最高 | 前端工程量翻倍、挤占 1 MB 存储、拉长测试与社区审核周期 |

**最终拍板：选定路线 2（听感双核版）**。它精准命中两大绝对反目标，同时把复杂度和审核风险控在合理区间；独立全屏工坊留待 2.1 迭代。

---

## 5. 核心系统设计（已敲定决策）

### 5.1 全模式目录与四层画像引擎（`src/mode-catalog.mjs` + `src/profiles.mjs`）
1. **20 个官方内置模式全覆盖**：在原有 15 个内置模式基础上补齐 Folia `0.8.x` 新增的 **5 个内置模式**（已对照 `chthollyphile/folia-major` 官方源码核实）：
   - `machi`（町景）：微缩街景与移轴推拉对焦（`pace: 'medium'`, `valence: 'neutral'`）；
   - `nebbia`（雾笺）：起雾车窗写歌词、雨滴与雾气吞字（`pace: 'static'`, `valence: 'melancholic'`）；
   - `metaphor`（隐喻）：融球、半调网点与颗粒硬切实验影像（`pace: 'dynamic'`, `valence: 'neutral'`）；
   - `tune`（调谐）：上方飘行歌词配地平线小角色与场景互动（`pace: 'medium'`, `valence: 'upbeat'`）；
   - `miro`（米偌）：手写体歌词与纸面波纹、支持雪夜模式（`pace: 'static'`, `valence: 'melancholic'`）。
2. **精选社区第三方模组手写画像（`MOD_MODE_PROFILES`）**：覆盖当下社区高频模组（重点精修 `huajian` 花笺 2.0.2、以及 `cinerama` 巨幕、`vinyl-disc` 黑胶唱片、`wave-light` 动感波光、`sweet-lyrics`、`visualizer52hz` 52Hz、`miside-drop`、`stardrift`、`kotonoha`、`letterpress`、`moonfall`、`sandglint`、`huayu`、`visualizer-kinetic`、`visualizer-motionlab` 等），按精确 `modeId` 匹配、再按 `modId` 兜底。
3. **统一双轴标签字段**：每一份模式画像（内置 / 精选社区 / AI 生成 / 骨架）都必须携带两个显式护栏属性：
   - `pace`: `'static' | 'medium' | 'dynamic'`（视觉动态度分档）；
   - `valence`: `'melancholic' | 'neutral' | 'upbeat'`（画面情绪极性分档）。
4. **四层画像解析优先级（`profileOf(modeInfo)`）**：
   - 第 1 层：**用户选角室覆盖**（用户手填的一句话印象、可选手动指定的 `pace`/`valence` 修正）；
   - 第 2 层：**内置 / 精选社区手写画像**；
   - 第 3 层：**AI 首次自动认知缓存**（存入 `modeProfiles`，以 `mode.id + mode.label` 判过期；批量把未知模式的 `id / label / modId / tuning 选项名` 一次发给 LLM 生成画像与 `pace/valence`，开关 `describeMods` 默认开；**工程决定：启动/检测到未缓存新模组且已配置接口时，在后台静默异步批量认知，绝不阻塞首首歌切歌，首首歌先走第 4 层骨架，认知落盘后后续歌曲自动生效**）；
   - 第 4 层：**保守中性骨架**（`pace: 'medium', valence: 'neutral'`，五轴 `0.5`，附带 `-0.12` 打分惩罚，确保刚装的新模组可被选中但不会盲抢高置信模式）。
5. **动态 `tuning` + 动态 `beatEffects`（含 `parts`）Schema + 幻觉 ID 拦截**：
   - `host-adapter.mjs` 删除 `if (!MODE_PARAMS[mode]) return {}` 及静态 `BEAT_EFFECTS` 白名单硬过滤，以宿主 `listModes()[].tuning` 与 `listModes()[].beatEffects`（含 `id / label / source / parts[]`）为唯一权威；
   - `params.mjs` 退化为增强层：提供内置模式的中文语义说明与 `PARAM_GATES`/`EFFECT_GATES` 门控；凡宿主宣布包含 `parts` 的鼓点效果，按 `parts: { [partKey]: 0..2 }` 读写与懒快照（不写无用的单一 `strength`）；第三方模组 `tuning` 为空对象时跳过 `setTuning` 并在 Step 2 Prompt 中明示“该模式无需调参”；
   - Step 2 输出的 `mode` 与 `altMode` 均严格校验：必须存在于当前 `listModes()` 活列表、且不在用户屏蔽列表内；否则自动回退至通过硬护栏的本地打分最高候选。

### 5.2 斩断两大死雷的导演决策内核（`src/ranker.mjs` + `src/prompts.mjs` + `src/director.mjs`）

#### A. 双轴硬护栏（Hard Guardrails）
- **判定来源（工程决定 — 混合方案）**：Step 1 `BRIEF_SYSTEM` 新增紧凑输出字段 `pace`（`'static' | 'medium' | 'dynamic'`）与 `valence`（`'melancholic' | 'neutral' | 'upbeat'`，要求明确识别“反差舞曲”）；同时提供纯本地确定性推导函数 `inferSongAxes(brief, audio)`，用于平滑兼容 `1.1.0` 老缓存与开发版 42 首基线评测缓存（无须强制重跑花钱），并在音频指纹就绪时叠加实测能量覆盖 `songPace`。
- **能量硬禁区**：
  - 当歌曲 `songPace === 'dynamic'`（或实测音频 `paceHint === 'dynamic'`）→ **硬性过滤掉 `pace === 'static'` 的模式**；
  - 当歌曲 `songPace === 'static'` 且 `energy.overall <= 0.35` → **硬性过滤掉 `pace === 'dynamic' && valence === 'upbeat'` 的高躁动表演模式**。
- **情绪硬禁区**：
  - 当歌曲 `songValence === 'melancholic'`（悲伤/暗郁/痛楚，且非刻意反差舞曲）→ **硬性过滤掉 `valence === 'upbeat'` 的欢快/甜腻模式**；
  - 当歌曲 `songValence === 'upbeat'`（欢快/明亮/元气）→ **硬性过滤掉极端暗郁压抑的 `valence === 'melancholic' && pace === 'static'` 模式**。
- **安全降级**：仅当用户屏蔽过多导致通过硬护栏的可用模式不足 2 个时，按「先放宽情绪、最后放宽能量」的顺序回退补足，并在理由中如实标注。

#### B. 「1 主 + 1 备」记忆防连撞 + 近期冷却
- **近期播放冷却表 `recentModes`**（持久化存最近 4 首实际应用的模式 ID）：
  - 上一首刚用过（index 0）：本地打分强惩罚 `-0.45`；
  - 倒数第 2 首（index 1）：`-0.22`；
  - 倒数第 3 首（index 2）：`-0.10`；
  - 倒数第 4 首（index 3）：`-0.04`。
- **Step 2 一次产出主备方案（0 额外调用）**：
  - 本地 `ranker` 从通过硬护栏的模式中选出 Top 4（且确保至少包含 2 个不在 `recentModes[0..1]` 中的候选），送入 Step 2；
  - Prompt 明示上一首刚用过的模式，要求 AI 输出：
    - `mode`（主选模式）+ `params` + `beatEffects` + `animationIntensity`（`'calm' | 'normal' | 'chaotic'`）+ `reason`；
    - `altMode`（同气质备选模式：必须从候选里挑一个**不同于 `mode`**、同样通过硬护栏的备选，用于熟歌连播防撞）+ **`altParams`（工程决定：同一次输出顺带给内置有参 `altMode` 带上 2~3 个轻量贴合参数，第三方模组为空；若滑向本地替补模式而非 `altMode`，则复位至该模式的懒快照原值，彻底避免残留上一首极端参数）**。
- **熟歌命中记忆与「锁定」极简交互规则（作者已拍板）**：
  - **数据与升级兼容**：独立字段 `locked: boolean`（默认 `false`）。无论是 `1.1.0` 升级/导入的历史手动记录 `entry.u`，还是在面板点「换成」或 Folia 原生界面手动切模式，**一律只设为该歌的“首选模式”（`locked` 默认仍为 `false`）**，依然享受防连撞保护；只有用户主动点亮「📌 锁定这首歌」才置为 `locked: true`；点取消锁定时仅把 `locked` 改回 `false`（仍保留你的首选记忆，不粗暴清空）。
  - **播放路由（对用户呈现为极简三态）**：
    1. **已锁定（`locked: true`）**：永远只用当前模式，撞车也不换；面板显示 `📌 已锁定`；
    2. **未锁定且不撞车**：直接放这首歌的首选模式（含参数/鼓点/动效强度）；面板显示 `记忆命中`；
    3. **未锁定但刚巧和上一首撞车**：0 费用自动滑向同气质备选 `altMode`（带 `altParams`）；若 `altMode` 失效或同样撞车，则从通过硬护栏的本地最高分非撞车模式取替补（并复位至懒快照原值防脏参数）；面板用大白话显示 `防撞车，临时换了个同风格`。

#### C. 全局动效强度联动（Folium 2.1 `animationIntensity`）
- 新增设置项「同时调整全局动效强度」（默认开）；
- Step 2 结合歌曲能量与情绪输出 `calm | normal | chaotic`，并与硬护栏联动兜底（例如悲伤静歌上限 `normal`、高能炸曲默认 `normal/chaotic`）；
- 应用时先读当前 `getAnimationIntensity()`，变化时才调 `setAnimationIntensity()`，并纳入懒快照与「恢复原来的设置」。

### 5.3 双层真实音频感知引擎（`src/audio-probe.mjs`）
1. **Layer 1：前瞻免权限直读 `folium.analysis`**：
   - 在准备/决策某首歌时，若 `typeof folium.analysis?.getBeats === 'function'`，异步并行尝试读取宿主已缓存的 `getBeats(song)` / `getDrums(song)`（读操作绝不触发 GPU 分析，无缓存返回 `null`）；
   - 若命中缓存，直接计算真实 BPM、平均鼓点冲击强度（`impact` / `strengths` 均值）与节奏占比，作为权威音频事实注入 Step 1 / Step 2 与硬护栏。
2. **Layer 2：`stageLayers` 隐形实时音频探针（默认开，设置可一键关闭）**：
   - 注册一个不创建任何可见 DOM / Canvas 的隐形舞台图层，在 `onFrame` 中节流采样（每 100ms 采样一次，零视觉与极低 CPU 开销）读取 `ctx.audio.getPower()` 与 `ctx.audio.getBands()`；
   - **按歌曲键聚合**（跨模式切换重挂时不丢累计数据）：累计有效帧数、总体能量均值与 P90 峰值、低频/鼓点频段占比、以及结合歌词行时间戳的主副歌动态落差；
   - 当歌曲有效采集时长 ≥ 45 秒或 ≥ 曲长 50% 时，生成极轻音频指纹 `a: { e, b, d, p, ph }`（约 40 B，`ph` 为 `'s' | 'm' | 'd'` 音频动静判定）写入 `song:<key>`。
3. **听后自动校准（专治“丧词炸曲”）**：
   - 若一首歌首次播放仅靠文字做出了决策，听完落盘音频指纹后发现**明显能量矛盾**（如文字简报 `pace === 'static'` 但实测音频 `ph === 'd'`，或反之）：
     - 绝不中途打断当前播放；
     - 仅在记忆中置位 `recal: 1`；下次播放或队列预取到这首歌时，携带实测音频指纹重跑一次低成本 Step 2（跳过 Step 1 省钱），刷新主备模式与动效强度并清除 `recal`。

### 5.4 三大真机痛点根治与面板「选角室」（`src/director.mjs` + `src/panel.mjs` + `src/import.mjs`）
1. **行边界安全切歌 + 8 秒超时兜底 + 锁解耦**：
   - `isSafeMoment(lines, pos)` 放宽为行边界判定：无时间戳 / 首句前 `0.3s` / 末句后 / 任意句末到下句起唱后 `0.35s` 的交界窗口均视为安全；
   - `applyWhenSafe` 增加 `MAX_WAIT_MS = 8000` 超时强制兜底（歌词时间轴不准或连绵说唱永不整首干等）；
   - 将等待切歌拆离出全局 `busy` 锁，改由单调递增的 `applyToken` 控制取消（新歌到来或用户手动切换时旧等待立刻退出），彻底不再阻塞下一首预取与按钮响应。
2. **零吞点击面板重绘**：
   - 彻底移除 `ctx.every(1000, render)`；
   - 改由 `director.onRender` 事件驱动为主 + 仅在存在进行中状态（如等待空隙/决策中）时启用模块级共享定时器（卸载时清理，避免宿主重挂页签叠加定时器）；
   - 每次重绘前计算轻量状态签名 `renderSignature`，无变化时零 DOM 操作；
   - 监听容器 `pointerdown` / `pointerup` / `pointercancel`，指针按住期间推迟重绘（加 2 秒超时强制释放兜底，防止宿主吞掉 `pointerup` 永久冻住面板）。
3. **即时「换成」+ 可取消后台调参**：
   - 点「换成」不再被 `busy` 拦截：立即执行 `setMode(mode)` 并在界面反馈完成；
   - 随后用递增的 `manualTuneEpoch` 在后台异步调参，若用户 1 秒内连换 3 个模式，前两次后台调参自动静默丢弃，只有最后一个生效。
4. **面板「选角室」与极简大白话交互升级**：
   - **极简原则**：严禁把音频数值、冷却权重、软/硬锁等内部概念搬上界面；所有徽章与按钮只说人话。
   - 当前歌曲卡保持清爽，仅增补三项轻信息：**动效强度标签（宁静/正常/狂热）**、**一句人话听感徽章（`已听过校准` / `听歌感知中` / `按歌词预判`）**、以及单个直白按钮**「📌 锁定这首歌」/「🔓 取消锁定」**；
   - 新增**默认折叠**的**「选角室 · 模组偏好」**区块（不干扰普通用户日常听歌），展开后：
     - 顶部三选一：`平衡混排` / `多用内置` / `多用模组`；
     - 列出当前宿主全部内置 + 第三方模式（徽章极简：`内置` / `精选` / `AI认识` / `待认识`）；
     - 每个模式就三个直白态：**⭐ 常用 / 普通 / 🚫 不用**，可展开填一句“告诉 AI 它适合什么歌”；
     - 底部保留「让 AI 重新认识新模组」与「导入旧版记忆（`pickFile`）」入口。
5. **旧数据无痛迁移（`src/import.mjs`）**：
   - 基于 `folium.ui.pickFile({ accept: 'any' })` 获取 `folia-mod://` 只读句柄并经渲染进程 `fetch(picked.url)` 解析 JSON（已验证 Folia `0.8.x` 可用；若旧宿主无 `pickFile` 则友好回退 `<input type="file">` 本地选择）；
   - 兼容两种真实历史数据格式：① `song:<source>:<id> -> { b, bAt, d, u }`（`lyric-ai-director-plus` 与 `all-mode-director`）以及 `taste` / `modeProfiles` / `recentModes`；② `decisions:online:<source>:<id> -> { mode, params, reason, at }`（初代 `lyric-ai-director`，导入时自动剥离 `online:` 前缀并生成无简报决策）；
   - 遵循**只补缺合并**原则：不覆盖本机已有记忆与口味，自动剔除指向已卸载模式的死决策。

### 5.5 全新 2.0 视觉门面
- 制作一张全新的 `1280×720` `lyric-ai-director-plus/preview.jpg`（使用 Folia 0.8.4 真机播放画面 + 焕新后的 2.0 右侧面板，清晰呈现「听感双核 + 1主1备防连撞 + 动效强度 + 选角室 + 第三方模组调度」卖点，经审美专项把关，彻底告别旧封面）；
- 重写 `mod.json` 描述、`README.md` 与社区提交文案，强化「听感双核 · 全模式防连撞歌词舞台导演」的原创旗舰定位。

---

## 6. 留给实施者的边界（What's Left to the Builder）

以下实现细节由实施阶段自行定夺，无需回问产品作者：
1. 面板内部 DOM 结构、CSS 类名与自适应 Folia 深浅色主题变量的具体样式细节；
2. 15+ 社区热门第三方模组手写画像的具体五轴数值微调（须遵守 `pace`/`valence` 双轴定义，且可通过评测与单测验证）；
3. `dev/build.mjs` 是否需要放宽对多行 import 的兼容（或保持单行 `import`/`export const` 规范）；
4. 新增单元测试（`dev/unit.mjs`）与浏览器端集成测试（`dev/harness-plus.html`）的 mock 夹具拆分方式；
5. 本地仓库目录默认就地保留在 `D:\folia protype shit` 并通过 Orca 独立 `new-child` worktree 开发，不擅自移动目录位置。
