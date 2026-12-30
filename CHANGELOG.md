# Changelog

All notable changes to `@oyang/dsh-poster-studio` are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

English | [中文](#中文)

## [1.3.11] - 2026-12-30

### Changed

- **`engines.dsh` widened to `>=0.2.3-alpha.4 <0.6.0-0`.** The previous bound
  `<0.4.0-0` rejects DSH 0.4.x outright: version matching includes prereleases, and
  `0.4.0-rc.2` sorts *above* `0.4.0-0` — so 1.3.10 refused to load there with
  `incompatible-version`. Verified on 0.4.0-rc.2: the plugin row reports
  `fiberPhase=active`, no bundle was skipped, `poster_design` works end to end
  (schema → handler → the persisted design read back), and `~/.dsh/poster-studio/`
  reads and writes as before. **The 0.5 line is admitted but unverified.** The upper
  bound keeps its `-0` sentinel deliberately: a plain `<0.6.0` would let every 0.6
  prerelease through, since `0.6.0-rc.1` sorts below `0.6.0`.
- **The plugin summary and the README version table now match reality.** Both still
  claimed "DSH 0.4.x is not adapted, verified on 0.3.0-rc.3", and the summary
  described capabilities several versions behind (PNG only, no batch variants, no
  per-size tuning). The table also gained an explicit row saying 1.3.6–1.3.10 are
  refused on 0.4.x, so anyone staying there gets a documented reason instead of a
  silent load failure.

## [1.3.10] - 2026-12-23

### Fixed

- **A batch of variants no longer drags the whole design around.** Only the
  headline takes part in a layout move. A variant used to set `x` on every text
  layer, but `x` is the *centre* of a text block, not its left edge — pulling a
  large headline's centre to 0.22 pushed half of the glyphs off the canvas, and
  photos, QR codes and badges were lifted off the spot they were placed on.
- **Layouts that put type on top of type are now dropped.** Twelve candidate
  layouts are built instead of six; each is measured against the bounds the
  renderer already computes, and a candidate that creates a *new* overlap is
  thrown away. Overlaps already in the design stay allowed, so a poster built
  around a watermark behind its headline keeps that look. On a dense real
  poster, two of the original six were headline-on-headline garbage; how many
  were dropped is now reported in the panel header.
- **Per-size overrides (「此尺寸独立」) no longer swallow a variant silently.**
  A variant expresses a layout for the size on screen, but overrides are merged
  on top of the layers at draw time — with that switch on, six variants differed
  only in palette and nothing said so. A variant now clears its own size's
  override bucket, both in the preview and when applied; undo brings it back.

### Added

- **A way to clear a batch.** Closing the panel only hides it — the React tree is
  never unmounted — so a batch could sit there all day with no way out short of
  reloading the whole GUI.
- **A stale batch marks itself.** A variant is a snapshot of the design at
  generation time, including that moment's canvas size, so clicking an old
  thumbnail after further editing replaces the current design and silently
  changes the size back. The batch now dims and explains itself, and stays
  clickable: it is a warning, not a lock.
- **A note when the backdrop image hides the palette.** The five colour slots
  drive the shader, which sits *behind* the backdrop image: on a poster with an
  almost opaque image, half of what a variant changes is invisible, and the
  natural conclusion was that the feature was broken.

## [1.3.9] - 2026-12-23

### Added

- **Twenty-three more typefaces, 29 in total**, picked for what posters need
  rather than what is fashionable:
  - Chinese, online: 志莽行书 (running), 柳建毛草 (cursive), 龙藏 (handwriting),
    站酷快乐 (rounded) and 霞鹜文楷 (running-regular). The last one is not on
    Google Fonts, so it comes from the author's own npm webfont package — its
    290+ `unicode-range` shards mean only the glyphs actually used get fetched.
  - Latin, online, grouped by the job they do: title / condensed (Anton,
    Bebas Neue, Oswald, Archivo Black, Alfa Slab One), geometric sans
    (Montserrat 100–900, Poppins, Space Grotesk), serif and fashion
    (DM Serif Display, Bodoni Moda, Cormorant Garamond), script
    (Great Vibes, Dancing Script, Pacifico).
  - Four faces that live on the machine rather than the network — KaiTi, a
    clerical face, a running-regular face, an amber face. They ship with
    Windows or Office, so nothing is downloaded and no licensing question arises.
- **A face this machine does not have can no longer be selected.** The picker
  labels it `(未安装)` and disables it, instead of quietly drawing 宋体. This is
  not readable from `document.fonts.check()` — it answers for whatever the chain
  finally resolved — and not from measuring a Chinese string either: a Chinese
  glyph is one em wide in every face there is, so an installed family and a
  missing one measure identical. So one glyph is rasterised against two fallbacks
  and the pixels are compared: an installed face differs, a missing one is
  pixel-identical to its fallback. 隶书 / 行楷 / 琥珀 come with Office or the
  Windows Chinese supplemental fonts; install them and those entries light up on
  their own, no update needed.
- **Structure for a 29-entry picker**: three groups — Chinese, Latin, installed
  here — and each layer's picker now draws its own label in the face it will
  render, so picking stops being guess-and-check.
- The smoke script now diffs the client's font list against the keys the host
  accepts. That gap fails silently — an unknown font key is dropped from the
  layer without any error — so it is a blocking assertion now.

### Changed

- The weight slider is finally real on Montserrat: the bundled copy is static
  weight 500, and the online variable face is what makes 100–900 travel.
- Two labels that were telling lies: Playfair Display now shows its full name,
  and Bebas Neue is marked 仅大写 / caps-only — it has no lowercase, which read
  as a broken font rather than as a property of the face.
- Poppins is requested with its nine weights listed one by one. It is not a
  variable font on Google Fonts, so a `wght@100..900` range request is refused by
  the CSS2 API and the face would silently never arrive.

### Fixed

- The release script's completion check diffs the whole release range now, not
  just the release commit, so a fix landed after tagging is no longer missed.

## [1.3.8] - 2026-12-23

### Fixed

- **The header controls work again in full screen, on the desktop.** Two
  independent causes, both specific to the desktop shell and invisible in a browser:
  - The Windows caption buttons are a native Electron `titleBarOverlay` painted on
    top of the web content, so no CSS `z-index` could cover them and the header's
    right-hand controls sat underneath. Full screen now reserves their band — the
    header gains 148px of `padding-right` — and only under `html[data-windows-titlebar]`:
    macOS keeps its traffic lights on the left, and a plain browser has no caption.
  - The shell paints a full-width window-drag band across the top 40px of the
    window (`.frame::before` with `-webkit-app-region: drag`). app-region is
    inherited and hit-tested by geometry, so `z-index` is simply ignored: every
    panel control under that band rendered and hovered normally but never received
    a click. The panel root now opts out of the drag region, which is exactly how
    the shell marks its own controls sitting inside the same band.
- **The status hints in the header work again** (`saved`, export progress): they sat
  in the same drag band, so their tooltips never appeared and the text could not be
  selected.

## [1.3.7] - 2026-12-23

### Added

- **A settings-panel toggle for full screen.** The header now carries a button
  that tucks the 300px sidebar away for an unobstructed look at the poster and
  brings it back with one more click. It only appears in full screen, and
  leaving full screen always restores the panel.

### Changed

- The full screen and restore buttons are drawn as inline SVG instead of
  printing the characters ⛶ (U+26F6) and ⤡ (U+2921); see the fix below.

### Fixed

- **Full screen keeps the settings panel and the export bar.** Both used to be
  dropped entirely, which turned full screen into a canvas you could not edit
  and could only leave with Esc. Full screen is now simply the panel enlarged:
  the size selector, the layer editor, the five tabs and the export controls
  all stay in place, and only the round corners, border, shadow and resize
  handles are dropped.
- **The restore button is no longer invisible.** UI fonts such as Segoe UI and
  Microsoft YaHei carry no glyph for U+2921, so the character-printed restore
  button rendered as an empty box and full screen looked like it had no way
  out — while the enter-full-screen ⛶ was visible, because Segoe UI Symbol
  does have that codepoint.
- **Dragging the header in full screen no longer moves the window.** The drag
  kept writing a `position` that full screen ignores, so the floating window
  reappeared somewhere unexpected after leaving full screen. The header no
  longer starts a drag there, and its cursor reads `default`.

## [1.3.6] - 2026-12-21

### Changed

- **`engines.dsh` now states the supported DSH range: `>=0.2.3-alpha.4 <0.4.0-0`.**
  The client has taken React 19 from the Host's shared browser module table
  since 1.3.4, and that table (`@deepseek-ai/dsh-client-ui-react`, providing
  `react` / `react/jsx-runtime` / `react-dom` / `react-dom/client`) ships with
  the Host since DSH 0.2.3-alpha.4 — it already carried React 19.3.1 then. A
  Host without the table cannot load the panel, so the manifest now refuses
  0.2.0–0.2.3-alpha.3 instead of failing later with a broken panel. The upper
  bound keeps 0.4.x out until it is adapted.
- The README documents the compatibility of every release line: 1.3.6 and
  1.3.4–1.3.5 need DSH 0.2.3-alpha.4 or newer, while 1.3.3 and earlier keep
  working on DSH 0.2.0 because they still bundle their own React 18 pair.
## [1.3.5] - 2026-12-21

### Fixed

- **A layer patch no longer fails the whole tool call.** A design saved by an
  older studio can lack a layer field — the 2027 poster carried no
  `lineHeight` on its subtitle and footer. Normalising such a layer wrote
  the missing field as an `undefined` property, and the Harness refuses any
  tool result that is not losslessly serialisable: `poster_design` answered
  with "value is not lossless JSON" while the design itself had been applied.
  Every layer field now falls back to a concrete default, and the agent
  summary drops undefined properties on the way out.

### Added

- `scripts/patch-semantics.test.mjs` covers the sparse layer case (18 checks).

## [1.3.4] - 2026-12-21

### Changed

- **The client now takes React 19 from the Harness browser module table**
  instead of vendoring its own React 18 UMD pair. A plugin must not ship its
  own React copy: React 18 elements carry `Symbol.for('react.element')` while
  React 19 expects `Symbol.for('react.transitional.element')`, and the host
  reconciler rejects a foreign element with "Minified React error #525".
  The client artifact shrinks from 578 KiB to 441 KiB, and `react` /
  `react-dom` move to `^19.3.1`. The panel and every slot occupant mount
  through `createRoot` from `react-dom/client`.
- The panel's own React root is rebuilt when the host detaches it: the host
  re-renders the panel on every update, and a watchdog rebuilds the root when
  its node leaves the document. Previously the panel could keep its pixels
  while its root was gone, so its buttons (size, fullscreen, close) stopped
  responding until the panel was reopened.

### Fixed

- **Compatibility with Hosts that do not expose `connection.requestRejection`.**
  Every studio route asks the Host whether a request must be refused before it
  answers. That API only exists on newer Harness releases; on an older Host
  the route answers on its own. The panel then works on DSH 0.3.0-rc.3 again:
  its size, fullscreen and close buttons respond and the preview poll
  returns.
- **An agent's `reset` and the panel's reset button now land on the same
  design.** The Host's default follows the bundled welcome preset, so the
  reset design carries the same headline, supporting line, credit, sizes and
  colours as the panel's own reset.

### Added

- `scripts/patch-semantics.test.mjs` asserts that the Host's default design
  matches `presets/welcome.json` (16 checks in total).

## [1.3.3] - 2026-12-17

### Fixed

- **Tool-call numbers and booleans are no longer silently discarded.**
  Some model bridges serialise every tool-call argument as text, so a design
  payload arrives as `{"shader":{"speed":"0.8"},"layers":[{"size":"36"}]}`.
  The studio validated those fields with a strict `typeof === 'number'` check
  and fell back to the previous value without a word, so an agent's numeric
  instructions (shader tuning, layer size, weight, position, opacity,
  letter spacing, backdrop opacity, `reset`) had no effect at all. Numeric
  strings and textual booleans (`"true"`, `"yes"`, `"on"`, `"1"`) are now
  coerced to their real types, on the Host and in the panel.

### Added

- `applyPatch` on the Host now merges `sizeOverrides` (per-canvas-size layer
  positions), matching the panel's behaviour. A tool can retune one canvas
  size without disturbing the others.

### Changed

- `scripts/patch-semantics.test.mjs` grew six cases covering stringified
  scalars: shader numbers, shader booleans, layer numbers, layer booleans,
  backdrop opacity, the `replace` flag, and per-size overrides. The suite is
  now 15 checks.

## [1.3.2] - 2026-11-30

- Bundled React pair so plugin occupants mount through one coherent React copy.
- QR emblem experiment reverted to the previous state.

## [1.3.1] - 2026-11-24

## [1.3.0] - 2026-11-16

## [1.2.1] - 2026-11-16

## [1.2.0] - 2026-11-15

## [1.1.0] - 2026-11-13

## [1.0.0] - 2026-11-09

---

# 中文

## [1.3.11] - 2026-12-30

### 变更

- **`engines.dsh` 放宽到 `>=0.2.3-alpha.4 <0.6.0-0`。** 原来的 `<0.4.0-0` 会把
  DSH 0.4.x 直接拒掉：兼容校验按含预发布的方式比较，而 `0.4.0-rc.2` 排在 `0.4.0-0`
  **之后**，所以 1.3.10 在 0.4 上会以 `incompatible-version` 拒载。已在 0.4.0-rc.2
  实测：插件行 `fiberPhase=active`、没有 bundle 被跳过、`poster_design` 端到端可用
  （schema 校验 → 处理 → 回读持久 spec）、`~/.dsh/poster-studio/` 读写正常。
  **0.5 线是放行但未验证。** 上界坚持写 `-0` 哨兵：只写 `<0.6.0` 会把整条 0.6
  预发布线放进来（`0.6.0-rc.1` 排在 `0.6.0` 之下）。
- **概述与 README 的版本适配表改成实话。** 两处还写着"DSH 0.4.x 尚未适配、实测
  0.3.0-rc.3"，而概述描述的仍是几个版本之前的能力（只有 PNG、没有批量变体、没有按
  尺寸独立微调）。表里另外补了一行，明说 1.3.6–1.3.10 在 0.4.x 上会被拒——留在旧版本
  的人至少能看懂为什么加载不出来，而不是拿到一个没有解释的失败。

## [1.3.10] - 2026-12-23

### 修复

- **批量变体不再把整张设计一起搬走**：现在只有主标题参与版式移动。以前变体会给每个
  文字层都改 `x`，而 `x` 是文本块的**中心**、不是左边缘——把大标题的中心拉到 0.22，
  就必然有一半字出画布；图片、二维码、角标也被从作者摆放的位置挪走。
- **会压住文字的版式现在会被淘汰**：候选从 6 组扩到 12 组，每张都用渲染器已经算好的
  图层矩形量一遍，凡是制造出**新的**重叠就丢掉。设计里本来就有的叠压照样保留——以大字
  压小字为意图的海报不会因此失去原有样子。在一张图层较多的真实海报上，原来 6 张里有
  2 张是"标题压在别的字上"的废图；淘汰了几个现在会写在面板标题栏。
- **「此尺寸独立」不再静默吃掉变体**：变体表达的是"当前尺寸的一套版式"，而该开关的
  覆盖值是在绘制时盖在图层之上的——开着它时六张变体只剩配色在变，且毫无提示。现在
  变体会清掉自己那一份该尺寸的覆盖桶（预览与应用都生效），撤销可以还原。

### 新增

- **可以清空一批变体**：关闭面板只是隐藏，React 树从不卸载，所以一批变体能在面板里
  挂一整天，而在此之前想丢掉它只能刷新整个 GUI。
- **过期的批次会自己标脏**：变体是生成那一刻的快照，连当时的画布尺寸一起带着——后面
  又改了很多东西再点旧缩略图，会覆盖当前设计并把尺寸悄悄拽回去。现在整批会降透明度并
  说明原因，同时保持可点：这是警告，不是锁死。
- **背景图挡住配色时会说明**：配色五格驱动的是着色器，而着色器在背景图**之下**——
  背景图接近不透明时，变体改动的另一半根本看不出来，而用户没有别的线索，只会以为功能坏了。

## [1.3.9] - 2026-12-23

### 新增

- **字体从 6 款增加到 29 款（+23）**，按海报实际需要挑的，不是按流行度：
  - 在线中文：志莽行书（行书）、柳建毛草（草书）、龙藏（手写）、站酷快乐（圆体）、
    霞鹜文楷（行楷）。霞鹜文楷不在 Google Fonts 上，改用作者自己发布的 npm webfont
    包——它按 290 多个 `unicode-range` 分片，只下载真正用到的字。
  - 在线西文，按用途分组：标题／压缩体（Anton、Bebas Neue、Oswald、Archivo Black、
    Alfa Slab One）、几何无衬线（Montserrat 100–900、Poppins、Space Grotesk）、
    衬线与时尚（DM Serif Display、Bodoni Moda、Cormorant Garamond）、
    手写花体（Great Vibes、Dancing Script、Pacifico）。
  - 四款**本机字族**（楷体、隶书、行楷、琥珀）：字体在本机而不在网上，随 Windows 或
    Office 安装，不下载、也不产生授权问题。
- **本机没有的字体现在选不了**：选择器标「（未安装）」并禁用，而不是悄悄换成宋体。
  这件事读不出来——`document.fonts.check()` 回答的是最终解析到的字体；比宽度也不行，
  汉字在任何字面里都近乎 1em 全宽，装了和没装宽度恒等。所以改成栅格化：同一个字分别
  对着两个回退画出来比像素，装了必有差异，没装则与回退逐像素相同。
  隶书／行楷／琥珀 来自 Office 或 Windows 的中文补充字体，装上后这几项自动解禁，
  不需要更新插件。
- **29 个选项的选择器加了结构**：分成「中文字体／西文字体／本机字体」三组，并且每层
  的字体下拉直接用将要渲染的字面显示自己的标签，选择不再靠试。
- 冒烟脚本现在会比对 client 的字体表与 Host 接受的 key。这个缺口是**静默失败**的——
  Host 不认识的字体 key 会把图层的字体直接丢掉且不报错——所以做成阻断式断言。

### 变更

- 字重滑杆在 Montserrat 上终于真正生效：内置那份是固定 500，在线可变版才让
  100–900 能走。
- 两处会误导人的标签：Playfair Display 显示全名；Bebas Neue 标注「仅大写」——
  它没有小写字母，此前被当成字体坏了，其实是字面本身的特性。
- Poppins 改为逐个列出九个字重。它在 Google Fonts 上不是可变字体，
  `wght@100..900` 这种可变区间请求会被 CSS2 API 拒掉，字体将静默加载不到。

### 修复

- 发版脚本的完成自检改为比对**整个发布区间**，而不是只看发布提交，
  打了 tag 之后再补的修复提交不会再被漏掉。

## [1.3.8] - 2026-12-23

### 修复

- **桌面端全屏时标题栏控件重新可用。** 两个互相独立的原因，都只出现在桌面端，
  在浏览器里复现不出来：
  - Windows 的 caption 按钮是 Electron `titleBarOverlay` 的原生叠加层，画在 web 内容
    之上，CSS `z-index` 压不住，header 右端控件正好被压在它下面。全屏现在让出这条带——
    header 的 `padding-right` 增加 148px——且只在 `html[data-windows-titlebar]` 下生效：
    macOS 的红绿灯在左侧，纯浏览器没有 caption，都不需要让。
  - 宿主把窗口顶部 40px 整条画成窗口拖拽带（`.frame::before` 带
    `-webkit-app-region: drag`）。app-region 会被继承、按几何命中，`z-index` 完全不参与：
    面板落在这条带里的控件渲染与 hover 都正常，却收不到点击。面板根节点现在整体退出
    拖拽区——这与宿主给同一条带内的自家控件标 `no-drag` 的做法一致。
- **标题栏的提示信息恢复**（已保存、导出进度等）：它们同样在那条拖拽带里，此前 hover
  提示弹不出、文本也选不中。

## [1.3.7] - 2026-12-23

### 新增

- **全屏时的「隐藏设置面板」开关。** 标题栏多了一个按钮，可把 300px 侧栏收起、纯看
  海报，再点一下即恢复。该开关只在全屏时出现，且退出全屏必定恢复面板。

### 变更

- 全屏与还原按钮改为内联 SVG 绘制，不再直接打字符 ⛶（U+26F6）与 ⤡（U+2921），
  原因见下方修复。

### 修复

- **全屏不再砍掉设置卡片与导出栏。** 此前这两块直接不渲染，全屏等于得到一张不能
  编辑、只能按 Esc 离开的画布。现在全屏只是把面板放大：尺寸选择、图层编辑、五个
  标签页与导出控件全部留在原位，只去掉圆角、边框、阴影与缩放手柄。
- **还原按钮不再隐形。** Segoe UI、微软雅黑等 UI 字体没有 U+2921 的字形，用字符画的
  还原按钮渲染成空白方块，全屏后看起来根本没有退出入口；而进入全屏的 ⛶ 看得见，
  是因为 Segoe UI Symbol 里有这个码位。
- **全屏时拖标题栏不再挪动窗口。** 此前拖拽仍会写入 `position`，而全屏忽略该值，
  于是退出全屏后浮动窗口出现在意料之外的位置。全屏下标题栏不再触发拖拽，
  cursor 也改为 `default`。

## [1.3.6] - 2026-12-21

### 变更

- **`engines.dsh` 现在写明支持的 DSH 范围：`>=0.2.3-alpha.4 <0.4.0-0`。**
  自 1.3.4 起客户端从宿主共享浏览器模块表取用 React 19，而该模块表
  （`@deepseek-ai/dsh-client-ui-react`，提供 `react` / `react/jsx-runtime` /
  `react-dom` / `react-dom/client`）自 **DSH 0.2.3-alpha.4** 起随宿主提供——
  当时提供的就已经是 React 19.3.1。没有该模块表的宿主无法加载面板，因此清单现在
  直接拒绝 0.2.0–0.2.3-alpha.3，而不是等面板坏掉才暴露问题；上界则把尚未适配的
  0.4.x 挡在外面。
- README 逐版本线写明兼容性：1.3.6 与 1.3.4–1.3.5 需要 DSH 0.2.3-alpha.4 及以上；
  1.3.3 及更早版本自带 React 18 渲染对，仍可在 DSH 0.2.0 上使用。

## [1.3.5] - 2026-12-21

### 修复

- **图层补丁不再让整次工具调用失败。** 旧版工作室保存的设计可能缺某个图层字段
  ——2027 海报的副标题与页脚就没有 `lineHeight`。归一化这样的图层时，缺失的字段
  被写成 `undefined` 属性，而 Harness 拒绝任何非无损序列化的工具结果：
  `poster_design` 会以 "value is not lossless JSON" 报错，尽管设计其实已经生效。
  现在每个图层字段都有具体的兜底值，Agent 摘要也会在返回前剔除 undefined 属性。

### 新增

- `scripts/patch-semantics.test.mjs` 覆盖字段缺失的图层用例（共 18 条）。

## [1.3.4] - 2026-12-21

### 变更

- **客户端改为使用 Harness 浏览器模块表里的 React 19**，不再捆绑自己的
  React 18 UMD 对。插件不应自带 React 副本：React 18 元素携带
  `Symbol.for('react.element')`，而 React 19 期望
  `Symbol.for('react.transitional.element')`，宿主调和器会以
  "Minified React error #525" 拒绝外来元素。客户端产物从 578 KiB 降到
  441 KiB，`react` / `react-dom` 依赖提升为 `^19.3.1`；面板与所有插槽占用者
  统一通过 `react-dom/client` 的 `createRoot` 挂载。
- 面板自身的 React 根在宿主将其摘除时会被重建：宿主每次更新都会重渲染
  面板，另有一个看门狗在节点离开文档时重建根。此前可能出现「面板画面还在
  但根已经没了」的状态——标题栏的尺寸、全屏、关闭按钮会全部失灵，直到重新
  打开面板才恢复。

- **兼容没有 `connection.requestRejection` 的旧版 Host。** 每个工作室路由都会先问
  Host 这个请求要不要拒绝；该 API 只存在于较新的 Harness 版本，旧版 Host 上路由
  自行应答。修复后本面板在 DSH 0.3.0-rc.3 上恢复正常：标题栏的尺寸、全屏、关闭
  按钮可点，预览轮询正常回传。
- **Agent 的 `reset` 与面板的重置按钮现在落在同一份设计上。** 宿主侧的默认
  设计跟随内置欢迎预设，因此重置得到的标题、副标题、落款、字号与配色与面板
  重置完全一致。

### 新增

- `scripts/patch-semantics.test.mjs` 断言宿主默认设计与
  `presets/welcome.json` 一致（用例总数 16 条）。

## [1.3.3] - 2026-12-17

### 修复

- **工具调用里的数字与布尔值不再被静默丢弃。** 有些模型桥接会把工具参数整体
  序列化成文本，于是设计指令到达时是 `{"shader":{"speed":"0.8"}}`、
  `{"layers":[{"size":"36"}]}` 这种形态。工作室此前用 `typeof === 'number'`
  严格校验，不匹配就悄悄回退到旧值，全程没有任何提示——于是 Agent 给出的
  数值类指令（着色器调参、图层字号、字重、位置、不透明度、字距、背景图不透明度、
  `reset`）全部无效。现在数字字符串与文本布尔值（`"true"`、`"yes"`、`"on"`、
  `"1"`）会被强制转换为真实类型，宿主端与面板端一致生效。

### 新增

- 宿主端 `applyPatch` 现已支持合并 `sizeOverrides`（按画布尺寸分别存放的图层
  位置），与面板行为对齐；工具可以只微调某一个尺寸而不影响其他尺寸。

### 变更

- `scripts/patch-semantics.test.mjs` 新增 6 组字符串化标量用例：着色器数值、
  着色器布尔、图层数值、图层布尔、背景不透明度、`replace` 标志、按尺寸覆写；
  用例总数增至 15 条。

## [1.3.2] - 2026-11-30

- 捆绑 React 副本，让插件 UI 挂在同一份 React 上渲染。
- QR 徽章实验回退。

## [1.3.1] - 2026-11-24

## [1.3.0] - 2026-11-16

## [1.2.1] - 2026-11-16

## [1.2.0] - 2026-11-15

## [1.1.0] - 2026-11-13

## [1.0.0] - 2026-11-09

[1.3.6]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.6
[1.3.5]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.5
[1.3.4]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.4
[1.3.3]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.3
[1.3.2]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.2
[1.3.1]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.1
[1.3.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.0
[1.2.1]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.2.1
[1.2.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.2.0
[1.1.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.1.0
[1.0.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.0.0
