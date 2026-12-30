# 花笺出品 · AI 歌词舞台总控

面向 Folia `0.8+`（Folium 2）的**听感双核 · 全模式防连撞歌词舞台总控**，由「花笺」作者打造，统管 Folia 全部 **20 个官方内置模式**与**所有已安装的第三方歌词模组**（不局限于单一模组）。

先通读整首歌词的情绪与起落，再结合本地真实音频能量与鼓点特征，为每首歌精准选角并联动调节样式参数、智能动感分部鼓点与全局动效强度；连续听歌时自动错开相邻舞台，做到一歌一景、动静贴合、极简零打扰。

> 升级与溯源说明：本模组由原 **「AI 歌词动画导演 Plus」** 在 `2.0` 正式更名焕新而来（当前版本 `2.0.1`），底层模组 ID 保持 `lyric-ai-director-plus` 不变，`1.1.0` / `2.0.0` 老用户可直接原地无缝升级、历史记忆与 API 密钥零丢失（升级后首次使用会提示确认密钥与当前服务地址的绑定归属）。早期部分参数白名单与请求兼容逻辑基于 [duoduo1232/lyric-ai-director](https://github.com/duoduo1232/lyric-ai-director)（MIT），现已在 `2.0` 中按模块化架构与 Folium 2 能力全面重构。

![花笺出品 · AI 歌词舞台总控 2.0 预览](lyric-ai-director-plus/preview.jpg)

## 2.0 核心能力

1. **一歌一景，连播绝不撞车**
   - 维护最近 4 首的播放冷却表，并在单次定稿中同步生成「1 个主选舞台 + 1 个同气质防撞备选」（零额外 AI 调用）。
   - 命中熟歌记忆时，若恰好与上一首撞车，会零费用自动滑向同气质备选（面板大白话提示「防撞车，临时换了个同风格」）；只有主动点亮 **「📌 锁定这首歌」**，该曲才会始终固定当前舞台。
2. **动静 × 悲喜双轴硬护栏 + 双层本地真实听感**
   - 在本地选角前执行能量与情绪双轴约束：高能强鼓点歌曲不会落入静态慢节奏模式，悲伤克制歌曲不会切进欢快派对舞台。
   - **双层本地音频感知（绝不上传音频）**：优先只读宿主已缓存的 `folium.analysis` 节拍与鼓点数据（不触发额外分析）；同时通过零画面开销的 `stageLayers` 隐形探针在播放时本地采样能量与低频占比，生成约 40 字节的轻量音频指纹。若发现歌词与实测能量明显矛盾（例如“丧词快歌”），不打断当前播放，下次重放时自动以低成本校准。
3. **全 20 官方内置 + 全部第三方模组「选角室」**
   - 完整覆盖 Folia `0.8` 全部 **20 个官方内置模式**（包含新增的町景 `machi`、雾笺 `nebbia`、隐喻 `metaphor`、调谐 `tune`、米偌 `miro`），并内置 17 个高频社区模组的精选视觉画像（含花笺、巨幕、黑胶唱片、动感波光、52Hz、星轨漂流、言叶、活字印书等）。
   - 检测到未收录的新第三方模组时，在后台静默批量认知并持久缓存（上限 100 个），绝不阻塞切歌；通过宿主动态 `tuning` 与 `beatEffects`（含 `parts` 分部强度）驱动参数，拦截无效 ID。
   - 面板内置默认折叠的 **「选角室 · 模组偏好」**：支持整体倾向三选一（`平衡混排 / 多用内置 / 多用模组`），逐个模式标记 `⭐ 常用 / 普通 / 🚫 不用`，并可写一句大白话备注告诉 AI 它适合什么歌。
4. **全局动效强度联动与按维度让步**
   - 按歌曲能量与情绪自动协调 Folium 2.1 全局动效强度（`宁静 / 正常 / 狂热`），并在首次修改任意模式参数、鼓点或动效强度前按需记录懒快照，随时可一键「恢复原来的设置」。
   - 用户手动仅调动效强度时，总控只停止覆盖本首动效强度，仍正常负责模式与参数；不触碰壁纸、背景、主题、均衡器或智能动感总开关。
5. **稳健流畅的日常体验与旧记忆迁移**
   - **行边界安全切歌 + 8 秒超时兜底**：句间空隙平滑切换，连绵说唱或无精确轴歌词也不会整首干等，且等待切歌不锁死面板与预取。
   - **零吞点击事件驱动重绘 + 即时「换成」**：取消每秒暴力轮询，按住控件期间暂缓刷新；点「换成」立即生效，后台异步调参支持连续切选自动取消旧任务。
   - **旧版记忆只补缺导入**：在选角室底部支持通过文件选择器导入原「AI 歌词动画导演 Plus」、衍生版或初代 `lyric-ai-director` 的历史记忆，只补缺不覆盖，自动跳过已卸载的模式。

## 工作流程

每首新歌仍保持 **2 次 AI 调用**（听过的歌直接命中本地记忆，不再花钱）：

1. **理解整首歌（第 1 步，每首仅一次）**：AI 阅读歌名、歌手、整首歌词结构，并结合已有本地音频事实，提炼简报、情绪、标签、意象、画面五轴，以及动静（`pace`）与悲喜（`valence`）双轴判定。
2. **硬护栏筛选与本地打分（零调用）**：过滤能量/情绪违和模式，叠加近期 4 首冷却、选角室偏好与个人口味记录，挑出 Top 4 候选。
3. **一次定稿（第 2 步）**：AI 同步输出主选舞台、同气质防撞备选、贴合参数、鼓点效果（含分部强度）与全局动效强度。
4. **提前准备与听后校准**：当前曲目播放期间后台预备下一首队列曲目；本地听感指纹就绪且与纯歌词预判冲突时，标记下次自动校准。

## 安装与版本要求

- **环境要求**：`Folia >= 0.8.0`（`Folium 2`），仅在主播放窗口（`contexts: ["main"]`）激活，不侵入导出窗口。
- **模组市场**：在 Folia 模组市场搜索「花笺出品 · AI 歌词舞台总控」或「舞台总控」安装；原「AI 歌词动画导演 Plus」`1.1.0` 老用户直接原地更新即可（保持 `id: "lyric-ai-director-plus"` 不变，记忆与密钥零丢失）。
- **手动安装**：从 Release 下载 `lyric-ai-director-plus-<版本>.zip`，拖入 Folia「设置 → 模组」。

## 配置说明

打开 **设置 → 模组 → 花笺出品 · AI 歌词舞台总控**：

1. **服务商**：内置 **12 个预设**——OpenAI、DeepSeek 深度求索、阿里云百炼（通义千问）、智谱 BigModel（GLM）、月之暗面 Kimi、火山方舟（豆包）、硅基流动 SiliconFlow、OpenRouter、Google Gemini（OpenAI 兼容端点）、本机 Ollama、本机 LM Studio，以及任意兼容 OpenAI 接口的「自定义」地址。
2. **API 密钥（按规范化接口地址独立绑定）**：由 Folia 系统级加密保存，并与规范化后的服务地址（仅允许 `https://` 或本机回环 `http://localhost` / `127.0.0.1` / `[::1]`）严格绑定；切换服务商、修改地址或切换到无需密钥的本机 Ollama / LM Studio 时，自动请求与预取会立即暂停以防旧密钥跨站外发，确认或单独配置后即刻恢复。
3. **模型与关闭“思考”**：打开播放页右侧 **「舞台总控」** 面板点 **测试连接** 查看可用模型列表。推荐选用响应快、无多余推理链的模型；插件默认自动为支持的接口关闭思考以省时省费。

| 设置分组 | 设置项 | 默认值 | 说明 |
|---|---|---|---|
| 接口 | 服务商 / 接口地址 / 模型 / API 密钥 | 自定义 | 兼容任意 OpenAI Chat Completions 接口与本机模型 |
| 接口 | 关闭“思考” / 温度 | 自动 / `0.3` | 避免推理模型耗时翻倍；温度越低选角越稳 |
| 行为 | 换歌时自动决策 | 开 | 关掉后仅在手动点「为这首歌决策」时运行 |
| 行为 | 同时调整参数 | 开 | 关掉后只切模式；首次改动前自动按需快照 |
| 行为 | 同时调整智能动感（鼓点效果） | 开 | 需自行在 Folia「歌词样式 → 全局」打开智能动感，支持分部强度 |
| 行为 | 同时调整全局动效强度 | 开 | 自动切换 `宁静 / 正常 / 狂热`，手动调整后本首自动让步 |
| 行为 | 学习我的口味 | 开 | 记录最近 30 条手动切换与 👍 / 👎 反馈，面板可一键清除 |
| 行为 | 记住每首歌的选择 / 提前为下一首做准备 | 开 / 开 | 单曲记忆上限 450 首，队列预备支持在线曲目 |
| 行为 | 省钱模式 / 偏好提示 | 关 / 空 | 本地第一名明显领先时跳过第 2 步；偏好提示支持自然语言约束 |
| 听感与模组 | 开启真实听感感知与听后校准 | 开 | 本地零画面开销感知节奏与能量，绝不上传音频 |
| 听感与模组 | 自动认识新安装的第三方模组 | 开 | 后台静默生成新模组视觉画像并持久缓存，不阻塞切歌 |
| 花费显示 | 货币 / 输入输出单价 | 人民币 ¥ / `0` | 填入服务商每百万 token 单价后实时估算花费 |

## 面板与命令面板

在播放页右侧切换到 **「舞台总控」** 页签，可一眼查看当前状态（`记忆命中` / `防撞车，临时换了个同风格` / `📌 已锁定`）、听感徽章（`已听过校准` / `听歌感知中` / `按歌词预判`）、动效强度、当前舞台与理由、防撞备选、歌曲简报、本地打分前 5 名、下一首预备进度、token 与花费统计，以及默认折叠收纳的 **「选角室 · 模组偏好」**。

按 `Ctrl+K` 搜索「舞台总控」（或「AI / 导演」）可使用全部快捷命令：
- 舞台总控：为这首歌决策
- 舞台总控：锁定 / 取消锁定这首歌的模式 📌
- 舞台总控：这个模式合适 👍
- 舞台总控：不合适，换一个 👎
- 舞台总控：重新挑选模式
- 舞台总控：重新理解整首歌
- 舞台总控：恢复原来的设置
- 舞台总控：测试连接
- 舞台总控：打开面板

## 隐私与存储边界

- **仅发送到你配置的接口**：歌名、歌手、专辑、歌词及歌词结构特征、当前主题名称与简介，以及本地提炼的极简音频数值特征摘要（如能量均值/峰值与低频占比）。
- **绝不发送**：原始音频文件或音频流、账号凭据、完整听歌历史，也不向任何第三方服务器回传数据或下载执行远程代码。
- **本机存储**：保存在 Folia 分配给本模组的 `mod-data.json`（硬上限 `1 MB`），单曲记忆上限 **450 首**、第三方模组 AI 画像上限 **100 个**；触及容量边界时自动分轮淘汰最旧歌曲记忆，完整保留你的口味与选角偏好。

## 权限清单（Folium 2 公开接口 · 零 `internals`）

本模组仅申请以下 **7 项** Folium 2 正式公开权限，**不使用任何 `internals` 内部接口**，也不申请壁纸、背景、主题写入或均衡器控制权限：

| 权限 | 用途说明 |
|---|---|
| `filesystem.data` | 在模组私有数据目录持久化保存单曲记忆（上限 450 首）、口味记录、选角室偏好、模组画像与按需快照 |
| `net.fetch` | 仅请求用户在设置中配置的 AI 接口（决策与测试连接拉取模型列表），不访问任何其他地址 |
| `visualizer.mode` | 读取可用内置与第三方歌词模式列表，并在安全时机切换舞台 |
| `visualizer.tuning` | 按宿主公开的动态 `tuning` schema 读取与调节当前模式样式参数，并支持一键恢复原值 |
| `visualizer.beatEffects` | 按宿主动态 `beatEffects` schema 调节当前模式的鼓点效果及 `parts` 分部强度（不改智能动感总开关） |
| `visualizer.animationIntensity` | 按歌曲动静与情绪联动调节全局动效强度（`calm / normal / chaotic`），用户手动改动时立即让步 |
| `stageLayers` | 注册一个不创建任何可见 DOM / Canvas 的隐形只读音频探针，在本地节流采样能量与频段以实现听后校准（设置中可随时一键关闭） |

## 开发与测试

源码位于 `src/`，零运行时外部 npm 依赖，使用单文件未压缩产物 `lyric-ai-director-plus/client.mjs` 发布以方便社区审阅：

```sh
node dev/build.mjs        # 打包发布版（裁剪评测集与开发工具）
node dev/build.mjs --dev  # 打包带 42 首评测集的开发版
node dev/unit.mjs         # 运行全部单元测试
```

模拟宿主集成测试位于 `dev/harness-plus.html`（在仓库根目录执行 `python -m http.server 8766` 后访问 `http://localhost:8766/dev/harness-plus.html`）。

## 许可

MIT License，详见 `lyric-ai-director-plus/LICENSE`。

---

**English Summary**: **Huajian Studio · AI Lyric Stage Controller 2.0** (formerly *AI Lyric Director Plus*, keeping mod ID `lyric-ai-director-plus` for seamless in-place upgrades) is a dual-core audio-aware lyric stage controller for **Folia >=0.8.0 (Folium 2)**. It analyzes full lyrics alongside two-layer local audio perception (zero-permission read of cached `folium.analysis` beats/drums plus an optional zero-visual-overhead `stageLayers` local energy probe for post-listen recalibration — audio is never uploaded) to orchestrate **all 20 official built-in modes and every installed third-party lyric visualizer mod**. Hard energy/valence guardrails, a 4-song recency cooldown, and a zero-extra-call primary + backup (`altMode`) router eliminate repetitive back-to-back stages and mismatched moods, while synchronizing dynamic mode tuning, per-part `beatEffects`, and global `animationIntensity` with lazy snapshot restore. Features a collapsed-by-default Casting Room (`favorite / normal / ban` + custom notes), single-song lock, 450-song local LRU memory, and merge-only legacy data import. Works with any OpenAI-compatible API or local Ollama / LM Studio, using only 7 public Folium 2 permissions and zero `internals`.
