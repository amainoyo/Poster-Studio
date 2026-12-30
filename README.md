# Poster Studio（海报创作）

**作者 Author**: Oyang · **License**: MIT · **Requires DSH ≥ 0.2.3-alpha.4**（实测 0.4.0-rc.2）

[简体中文](#简体中文) · [English](#english)

<p align="center">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-1-tech-banner.png" width="860" alt="Poster Studio — 科技横幅 / tech banner">
</p>

**官方模板库 · Official templates**

<p align="center">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-1-tech-banner.png" height="140" title="科技横幅">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-2-event-poster.png" height="140" title="活动竖版">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-3-gold-festival.png" height="140" title="节庆红金">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-4-minimal-dark.png" height="140" title="极简黑白">
  <img src="https://github.com/amainoyo/Poster-Studio/releases/download/v1.3.0/release-5-launch-wide.png" height="140" title="发布会横幅">
</p>

### 版本适配 / Version compatibility

| 本插件版本 | DSH 要求（`engines.dsh`） | 说明 |
|---|---|---|
| **1.3.11+** | `>=0.2.3-alpha.4 <0.6.0-0` | 放宽上界；已在 DSH 0.4.0-rc.2 实测（插件行 active、三个工具端到端、持久数据读写正常） |
| 1.3.6 – 1.3.10 | `>=0.2.3-alpha.4 <0.4.0-0` | 客户端从宿主共享浏览器模块表取用 React 19；宿主侧对 `connection.requestRejection` 做能力探测。**在 DSH 0.4.x 上会被拒**（`0.4.0-rc.2` 排在 `0.4.0-0` 之后） |
| 1.3.4 – 1.3.5 | `>=0.2.3-alpha.4 <0.4.0-0` | React 19 迁移、面板根自愈、重置语义统一、旧版 Host 兼容、图层字段缺失不再整调用失败 |
| ≤ 1.3.3 | `>=0.2.0` | 客户端自带 React 18 UMD 渲染对，任意宿主版本均可用 |

- **1.3.4 起，客户端不再自带 React 副本**，改为通过宿主模块表 `require('react')` /
  `require('react-dom/client')` 取用宿主那一份 React 19.3.1。该模块表自
  **DSH 0.2.3-alpha.4** 起提供（`@deepseek-ai/dsh-client-ui-react`，随宿主提供
  `react` / `react/jsx-runtime` / `react-dom` / `react-dom/client`）。宿主缺少该
  模块表时面板无法加载，请改用 1.3.3 或更早版本。
- **1.3.4 起，宿主侧路由对 `connection.requestRejection` 做能力探测**：该 API 只
  存在于较新的 Harness 版本，旧版 Host 上路由自行应答——面板按钮与预览轮询均正常。
- **上界 0.6.0（1.3.11 起）**：`engines.dsh` 一旦声明就由它单独裁决，宿主版本不在范围内
  时插件拒绝加载并报 `incompatible-version`。写成 `<0.6.0-0` 而不是 `<0.6.0` 是必要的：
  兼容校验按含预发布的方式比较，而 `0.6.0-rc.1` 排在 `0.6.0` **之下**，只写 `<0.6.0`
  会把整条 0.6 预发布线全放进来。0.5 线是**放行但未验证**。
- 已在 **DSH 0.4.0-rc.2** 上实测：插件行 `fiberPhase=active`、`poster_design` /
  `poster_preview` / `poster_export` 端到端可用、`~/.dsh/poster-studio/` 持久数据读写
  正常（0.3.0-rc.x 上验证过同一路径）。

---

<a id="简体中文"></a>

## 简体中文

DeepSeek Harness 桌面版插件：浮动海报设计面板（可拖动 / 缩放 / 关闭，不占用对话主列），
官网着色器背景 + 中英文字体，全部设计要素可视化编辑，也可在**任意会话用自然语言直接驱动**。

### 功能一览

- **画布**：5 个预设尺寸（1080×1350 / 1080×1920 / 1920×1080 / 1080×1080 / 1200×628）+ 自定义 WxH（200–4000）；「全部尺寸」网格模式带虚线适配预览；同一套文案可**按尺寸独立微调**位置与字号，各尺寸互不影响
- **图层**：文字 / 图片 / 二维码 / 角标四类；锁定、拖拽对齐吸附（画布中线 / 三分线 / 其他图层边缘，容差 6px）；旋转（−180°~180°）、水平 / 垂直翻转
- **文字**：字号 8–2000，字重 100–900 全连续（中文自动挂思源黑体可变字体），**25 款在线字体**分中／西两组（fonts.loli.net 与 jsDelivr，离线回退系统字体）：中文 10 款（思源黑/宋、站酷小薇/黄油/快乐、毛笔楷书、志莽行书、柳建毛草、龙藏手写、霞鹜文楷），西文 15 款（Playfair Display、Anton、Bebas Neue（仅大写）、Oswald、Archivo Black、Alfa Slab One、Montserrat 100–900、Poppins、Space Grotesk、DM Serif Display、Bodoni Moda、Cormorant Garamond、Great Vibes、Dancing Script、Pacifico）；另 **4 款本机字族**（楷体 / 隶书 / 行楷 / 琥珀——不下载、看本机，缺字体时选择器直接禁用而不是悄悄换成宋体）。西文字体用在中文图层也能正常出字（中文自动落到后面的系统链），描边 / 阴影（平方根响应曲线，低档灵敏）；**渐变填充**（双色上下渐变）、**彩色辉光**、**竖排文字**
- **背景**：着色器 5 色槽 + 调校参数；背景图上传（自动压缩 jpeg ≤2400px，cover 铺满 + 透明度）；内置配色方案库 6 套 + 自定义保存
- **工作流**：💾 命名版本快照（🕘 面板：缩略图列表、一键回滚、删除——本体与索引同清），可 📌 **钉住**版本 / 条目豁免滚动淘汰、重启仍保留；AI 文案 / 批量变体；导入 / 导出 JSON 模板（图片全部内嵌，跨机可用）；记住上次所在标签页；双击画布文字直达该图层卡片
- **官方模板库**：5 款一键套用再改——科技横幅 / 活动竖版 / 节庆红金 / 极简黑白 / 发布会横幅（整版替换配色、着色器与排版）
- **导出**：面板「导出图片」支持 **PNG / JPG / WebP**（后两者可调质量），弹系统另存为；同时自动回流一份到宿主 `exports/`，供 `poster_export` 工具在会话里直接交付
- **AI 工具**：`poster_design`（自然语言改设计）、`poster_export`（交付最近导出）、`poster_preview`（把当前画布渲染成图片交给视觉模型**亲眼自检、迭代调稿**）

### 自然语言用法（任意会话）

面板由宿主侧 `poster_design` / `poster_export` / `poster_preview` 三个工具驱动，描述含中英触发词，中文会话直接说即可：

- 「把海报换成青绿色调」→ poster_design 改 colors
- 「海报背景换成 D:\某图.jpg」（≤4MB）→ background.image 支持本地路径，宿主自动内嵌
- 「给海报加一个金色 2027 大字层」→ layers 参数增改任意图层（增量：未提及的层不受影响）
- 「不要副标题了」「把二维码删掉」→ remove: ["subtitle", "qr1"] 按图层 id 删除；删背景图用 background.image ""
- 「套用科技横幅模板」→ poster_design 设 size/colors/shader/layers（模板可整版替换）
- 「把海报导出来」→ poster_export 交付最近一次面板导出（PNG / JPG / WebP）
- 「把海报渲染出来看看」→ poster_preview 把当前画布渲染成 PNG 交给视觉模型，边看边改

### 安装

**方式 A（免构建，推荐）**：从 [Releases](../../releases) 下载 `oyang-dsh-poster-studio-<version>.tgz` 并解包，在 DSH 插件管理执行 install_bundle 指向解包目录，重启 DSH。

**方式 B（源码）**：

```
git clone https://github.com/amainoyo/Poster-Studio
cd Poster-Studio
npm run build        # 产物 client.js 不入库；改过模板/资源必须重建
```

然后在 DSH 插件管理执行 install_bundle 指向本目录，重启 DSH。

热更语义（开发时）：**Client 改动**（改模板后重新 build）刷新 DSH 窗口即生效；**Host 改动**（index.js）需重启桌面应用——工具与路由在启动时注册。

维护与发版流程（改完代码该提交到哪、版本号怎么走、怎么发版）见 [MAINTAINING.md](MAINTAINING.md)；日常发布一条命令：`node scripts/release.mjs <版本号> --dry-run`。

### 运行时数据（`~/.dsh/poster-studio/`）

| 文件 | 内容 |
|---|---|
| spec.json | 当前设计（宿主内存为准，客户端 3s 轮询同步） |
| versions.json | 历史版本索引（名称 / 时间 / 128px 缩略图，≤50） |
| versions/{id}.json | 版本快照本体（回滚数据源；面板删除按钮会连索引一起清） |
| palettes.json | 自定义配色（≤24 套） |
| exports/ | 面板导出回流的 PNG（≤20 个，poster_export 工具取最新） |

### 目录结构

```
index.js                Host：poster_design / poster_export 工具、/poster-studio/* 路由、spec/版本/配色持久化
src/client.template.js  Client 完整源码（工作台 UI、三层画布着色器渲染器）
build.cjs               构建：内联字体 base64、二维码库、内置预设（React 运行时由宿主模块表提供，不再内联）
assets/                 内联字体（DM Sans / Montserrat，SIL OFL，见 NOTICE）
presets/                内置预设（路由不可达时的面板兜底；格式=导出模板格式）
scripts/                测试与发布脚本（host-api-smoke.mjs 冒烟 / patch-semantics.test.mjs 语义单测 / release.mjs 发版）
locale/                 插件界面词条（管理页摘要取 meta.description）
```

### 实现要点（改动前必读）

- 渲染为三层画布：WebGL2 着色器 → 背景图 2D 叠加层 → 文字 2D 层（同一画布不能同时取 WebGL 与 2D 上下文）；预览 / 导出 PNG / 导出全部尺寸 / AI 变体 / 版本缩略图共用同一合成管线
- React 19 由宿主共享浏览器模块表提供（`require('react')` / `require('react-dom/client')`），插件不再自带副本——自带副本会让宿主调和器以 "Minified React error #525" 拒绝外来元素；宿主挂载入口全部 hook-free class 壳 + 多槽位租约
- 宿主侧调用 `connection.requestRejection` 前必须做能力探测：该 API 只存在于较新的 Harness 版本，旧版 Host 上没有它
- 归一化图层时每个字段都要有具体兜底值：兜底值本身可能是 `undefined`，而工具结果只接受无损序列化的 JSON
- 路由必须经 `ctx.inject(['connection','webServer'], …)` 延迟挂载（服务未就绪时一次性读取会静默跳过注册）
- Electron 中 `window.prompt/alert/confirm` 是 no-op，一律面板内自绘对话框
- 主题变量必须带暗色兜底：`var(--dsw-alias-label-primary, #e8e8ee)`（部分 token 运行时缺失）
- 工具返回给模型的输出一律有界：图片 dataURL 脱敏、render 摘要给全状态（信息不足模型就会自己去翻源码）
- 回归：`node scripts/host-api-smoke.mjs`（临时 profile，ALL PASS）+ `node scripts/patch-semantics.test.mjs`

---

<a id="english"></a>

## English

A poster-design plugin for [DeepSeek Harness](https://deepseek.com) desktop: a floating studio panel (draggable, resizable, never in the way) with the official-site animated shader backdrop and CN/EN typography — every design element is editable visually, **or driven in plain language from any chat session**.

### Version compatibility

| Plugin version | DSH requirement (`engines.dsh`) | Notes |
|---|---|---|
| **1.3.11+** | `>=0.2.3-alpha.4 <0.6.0-0` | Bound widened; verified on DSH 0.4.0-rc.2 (plugin row active, all three tools end to end, persistence reads and writes) |
| 1.3.6 – 1.3.10 | `>=0.2.3-alpha.4 <0.4.0-0` | The client takes React 19 from the Host's shared browser module table; the Host side capability-detects `connection.requestRejection`. **Refused on DSH 0.4.x** — `0.4.0-rc.2` sorts above `0.4.0-0` |
| 1.3.4 – 1.3.5 | `>=0.2.3-alpha.4 <0.4.0-0` | React 19 migration, panel-root self-heal, unified reset semantics, older-Host support, and no more whole-call failure on a sparse layer |
| ≤ 1.3.3 | `>=0.2.0` | The client bundles its own React 18 UMD pair and works on any Host version |

- **Since 1.3.4 the client ships no React copy of its own.** It takes the Host's
  React 19.3.1 through the shared browser module table
  (`require('react')` / `require('react-dom/client')`). That table ships with the
  Host since **DSH 0.2.3-alpha.4** (`@deepseek-ai/dsh-client-ui-react`, providing
  `react` / `react/jsx-runtime` / `react-dom` / `react-dom/client`). On an older
  Host the panel cannot load — stay on 1.3.3 or earlier.
- **Since 1.3.4 the Host routes capability-detect `connection.requestRejection`.**
  That API exists only on newer Harness releases; on an older Host the route
  answers on its own, and the panel's buttons and preview poll both work.
- **Upper bound 0.6.0 (since 1.3.11)**: once `engines.dsh` is declared it alone
  decides, so an out-of-range Host refuses the plugin with `incompatible-version`.
  The bound is written `<0.6.0-0`, never `<0.6.0`: matching includes prereleases and
  `0.6.0-rc.1` sorts *below* `0.6.0`, so a plain `<0.6.0` would admit the whole 0.6
  prerelease line. The 0.5 line is allowed but unverified.
- Verified on **DSH 0.4.0-rc.2**: the plugin row reports `fiberPhase=active`, all three
  tools work end to end, and `~/.dsh/poster-studio/` persistence reads and writes
  normally (the same path was verified on 0.3.0-rc.x).

### Highlights

- **Canvas**: 5 presets (1080×1350 / 1080×1920 / 1920×1080 / 1080×1080 / 1200×628) plus custom W×H (200–4000); an all-sizes grid preview with dashed fit guides; **per-size layout** — tweak a layer's position/size for one canvas size without affecting the others
- **Layers**: text / image / QR code / badge; locking and drag-to-snap alignment (centre, thirds, other layers' edges); rotation (−180°~180°) and horizontal / vertical flip
- **Typography**: sizes 8–2000 px, continuous weight axis 100–900 (Chinese auto-binds the Source Han variable font), **25 online faces** in two picker groups (fonts.loli.net and jsDelivr, offline fallback to the system stack) — 10 Chinese (Source Han Sans/Serif, three ZCOOL faces, Ma Shan Zheng, Zhi Mang Xing, Liu Jian Mao Cao, Long Cang, LXGW WenKai) and 15 Latin (Playfair Display, Anton, Bebas Neue — caps only, Oswald, Archivo Black, Alfa Slab One, Montserrat 100–900, Poppins, Space Grotesk, DM Serif Display, Bodoni Moda, Cormorant Garamond, Great Vibes, Dancing Script, Pacifico) — plus **4 machine faces** (KaiTi, clerical, running-regular, amber: nothing downloaded, and the picker disables the ones this machine lacks instead of quietly drawing 宋体). A Latin face on a Chinese layer still draws, because the Chinese glyphs fall through to the system chain behind it. Outline & shadow with perceptual response curves, plus **gradient fill** (two-colour), **coloured glow**, and **vertical text**
- **Backgrounds**: 5-slot shader palette with full tuning, backdrop image upload (auto-compressed, cover-fit, opacity), 6 built-in palettes + save your own
- **Workflow**: named version snapshots with thumbnails and one-click rollback; 📌 **pin** a version to exempt it from rolling eviction (survives restarts); AI copywriting & batch variants; JSON template import/export (images embedded, portable); remembers the last active tab; double-click canvas text to focus its layer card
- **Template pack**: 5 one-click starter templates (tech banner / event vertical / red-gold festival / minimal mono / launch banner) that set colours, shader and layout in one go
- **Export**: system Save-As for **PNG / JPG / WebP** (the latter two with adjustable quality), plus an automatic copy returned to the host so the `poster_export` chat tool can deliver it
- **AI tools**: `poster_design` (edit the design in plain language), `poster_export` (deliver the latest export), `poster_preview` (render the live canvas to an image so a vision model can **see it and iterate**)

### Natural-language control

Three host tools (`poster_design`, `poster_export`, `poster_preview`) are registered globally; their descriptions carry Chinese and English trigger words. Just say:

- "Retint the poster to teal tones" / 「把海报换成青绿色调」
- "Use D:\photo.jpg as the backdrop" (≤4 MB; local paths are inlined automatically)
- "Add a big golden 2027 headline" (incremental layer patch — other layers untouched)
- "Remove the subtitle and the QR code" (removal by layer id; `background.image: ""` drops the backdrop)
- "Apply the tech-banner template" / 「套用科技横幅模板」
- "Export the poster" / 「把海报导出来」
- "Render the poster so I can see it" / 「把海报渲染出来看看」(poster_preview hands the live canvas to a vision model to review and refine)

### Install

**Option A (no build, recommended)**: download `oyang-dsh-poster-studio-<version>.tgz` from [Releases](../../releases), extract it, then run `install_bundle <extracted directory>` in the DSH plugin manager and restart DSH.

**Option B (from source)**:

```
git clone https://github.com/amainoyo/Poster-Studio
cd Poster-Studio
npm run build
```

Then `install_bundle <this directory>` in the plugin manager and restart DSH. During development, client-side changes only need a window refresh after `npm run build`; host-side changes (`index.js`) require an app restart because tools and routes register at boot.

### Development checks

```
node scripts/host-api-smoke.mjs        # HTTP routes against a throwaway profile — expect ALL PASS
node scripts/patch-semantics.test.mjs  # layer-patch semantics unit tests
node scripts/release.mjs 1.3.7 --dry-run  # pre-flight for a release (drop --dry-run to ship)
```

Branch policy, version numbering and the full release procedure live in [MAINTAINING.md](MAINTAINING.md).

### License

MIT (see [LICENSE](LICENSE)). Bundled third-party assets keep their own licenses as listed in [NOTICE](NOTICE) — notably the DM Sans and Montserrat fonts under the SIL Open Font License.
