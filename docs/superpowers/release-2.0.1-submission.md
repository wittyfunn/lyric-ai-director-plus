# [模组更新] 花笺出品 · AI 歌词舞台总控 2.0.1

### 模组基本信息

- **模组名称**：**花笺出品 · AI 歌词舞台总控**（由原「AI 歌词动画导演 Plus」正式升级更名，右侧播放页签同步更新为「舞台总控」）
- **模组 ID**：`lyric-ai-director-plus`（**保持不变**，`v1.1.0` / `v2.0.0` 用户原地无缝升级，历史记忆与口味零丢失）
- **版本变更**：`1.1.0` → `2.0.1`（修复 `#495` 审查项）
- **宿主与 API 要求**：`folia: ">=0.8.0"` · `folium: 2` · `contexts: ["main"]`
- **开源仓库**：`https://github.com/wittyfunn/lyric-ai-director-plus`
- **开源协议**：MIT（基于 `duoduo1232/lyric-ai-director` 重构演进）
- **发布包文件**：`LICENSE`、`mod.json`、`client.mjs`（未压缩可读单文件构建）、`preview.jpg`

---

### 2.0.1 安全与凭据隔离修复说明（响应 `#495` 审查必改项）

1. **全链路统一服务地址规范化与严格协议白名单（`src/providers.mjs` & `src/llm.mjs`）**
   - 自动决策、后台预取、测试连接、列模型与配置保存全部共用单一 `normalizeServiceEndpoint` 校验；
   - 严格仅放行 `https:`，以及明确本机回环主机（`localhost`、`127.0.0.1`、`[::1]`）上的 `http:`；全面拦截非本机 `http:`（含公网域名、`0.0.0.0`、`[::]`、局域网网段、`localhost.evil.com`、`127.0.0.1.evil.com`）及含 `user:pass@` 的 URL。
2. **按规范化服务地址加密绑定密钥 + 发包执行层二次防外泄（`src/credentials.mjs` & `src/director.mjs`）**
   - 基于规范化后的 `endpointKey`（小写协议 + 小写主机 + 规范端口 + 规范基础路径，剥离尾 `/`、query 与 hash）在 `folium.secrets` 加密槽内独立绑定各服务地址密钥，`mod-data.json` 绝不落盘任何明文密钥；
   - 发包执行层 `createBoundFetch` 与 `llm.mjs` 双重核验目标规范化地址与密钥绑定归属：切换服务商、修改自定义地址或切换到无密钥本机回环服务时，物理剥离并阻断未绑定凭据头，本机无密钥请求 100% 不携带 `Authorization` / `x-api-key`。
3. **地址变更与 `1.1.0` / `2.0.0` 旧密钥升级暂停确认机制（`src/director.mjs` & `src/panel.mjs`）**
   - 从旧版升级存在未绑定 `apiKey` 或运行期切换服务地址后，自动决策与后台预取立即暂停（零自动发包、零旧密钥外发），在面板提供清晰的中文提示及显式「保存并绑定新密钥 / 确认旧密钥归属此地址 / 确认本机无密钥模式」操作入口。

---

### 2.0 系列主要功能与权限说明

- 统管 Folia 0.8 全部 **20 个官方内置模式**与**所有已安装第三方歌词模组**，内置动静×悲喜双轴硬护栏、4 首冷却与「1 主 1 备」零额外调用防连撞、双层本地真实听感校准（绝不上传音频）、全局动效强度联动、选角室模组偏好与按需懒快照恢复。
- 共声明 **7 项** Folium 2 公开权限（`filesystem.data`, `net.fetch`, `visualizer.mode`, `visualizer.tuning`, `visualizer.beatEffects`, `visualizer.animationIntensity`, `stageLayers`），**零 `internals` 调用**。
