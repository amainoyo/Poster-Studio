# AGENTS.md —— 给在本仓库工作的 AI 会话

你大概率是接手别人（或另一个会话）做到一半的活。**先读完本页再动手**，长文档是 [MAINTAINING.md](MAINTAINING.md)（版本线策略、发版细节、发布后自检）与 README 的「实现要点」。

## 这是什么

DSH（DeepSeek Harness）桌面版的插件 `@oyang/dsh-poster-studio`：一个浮动海报设计工作台 + 三个 AI 工具（`poster_design` / `poster_export` / `poster_preview`）+ `/poster-studio/*` HTTP 路由。

- **Host**：[index.js](index.js)（工具、路由、spec/版本/配色持久化）
- **Client**：[src/client.template.js](src/client.template.js) → `node build.cjs` → `client.js`（**构建产物，已 gitignore，不要提交**）
- 安装方式是 `link:` 指向本目录 → **`git pull` + 重建就是更新**，但 Host 代码只能靠重启 DSH 换掉

## 改代码前必读的硬约束

1. **新增图层字段要四处到位**，少一处就是线上故障：
   `index.js` 的 `normalizeLayer`（**必须给具体兜底值，不能留 `undefined`**，工具结果只接受无损 JSON）→ `poster_design` **输入** schema → `poster_design` **输出** schema（`additionalProperties:false`，漏字段＝每次调用都返回校验失败）→ `client.template.js` 的 `mergeSpec`。
   改完给 [scripts/patch-semantics.test.mjs](scripts/patch-semantics.test.mjs) 补一条断言。
2. **图层 patch 语义三端统一**：按 id 就地合并（未列出的层保留）、`remove:[id]` 删、`replace:true` 整体替换。
3. **不要自带 React**：`require('react')` / `require('react-dom/client')` 由宿主模块表提供（React 19）。自带副本会被 `Minified React error #525` 拒。
4. 调 `connection.requestRejection` 前**必须能力探测**（旧版 Host 没有它）。
5. 路由必须 `ctx.inject(['connection','webServer'], …)` **延迟挂载**（启动时一次性读取会静默跳过注册）。
6. 渲染三层合成：WebGL2 着色器 → 背景图 2D → 文字 2D（同一 canvas 不能同时取两种上下文）；预览/导出/变体/缩略图共用同一条管线。
7. Electron 里 `prompt/alert/confirm` 是 no-op → 面板内自绘对话框；主题 token 必须带暗色兜底 `var(--dsw-alias-label-primary, #e8e8ee)`。

## 提交纪律（重要：多会话并行）

- **别的 AI 会话可能正在同一个工作区提交**。动手前动手后都 `git status`；**只 add 自己改过的路径**，禁止 `git add -A` / `git checkout .` / `git reset --hard` / `git push --force`。
- 已推送的错用 `git revert`（历史公开，别的会话可能已基于它工作）。
- 主干是 `main`；`release/1.3.3`–`release/1.3.6` 是**老 DSH 用户的维护线**：只 cherry-pick，**绝不 merge 回 main**（会把 1.3.5 之前的旧 `normalizeLayer` 倒灌）。tag/Release 只打在 main 上。
- 代理：`git push` / `gh` 前 `$env:HTTPS_PROXY='http://127.0.0.1:10808'`。
- `git push` 常见退出码 1 的**假失败**：认 stderr 的 `old..new  main -> main`。
- 写文本文件用 node，别用 PowerShell `>`（PS 5.1 会写 UTF-16 BOM）。
- **不要碰用户数据** `~/.dsh/poster-studio/`（spec.json / versions / palettes 是用户作品）。
  ⚠️ **spec 是自动存盘的**：所以「只是用 DOM 点一下面板试试」等价于**修改用户作品**，
  改完不落盘只存在于你以为如此。要试字体/图层参数，先在浏览器里 `JSON.stringify` 出一份
  内存 spec 留底，或者干脆只读 `GET /poster-studio/spec`。
  另外手风琴里「刚点开的行」与「当前存在的 `<select>`」不保证同一层——按 DOM 顺序推断
  图层身份会写错对象；改图层必须用该层**文字内容**在 select 附近反向确认身份。
  （2026-12-23 踩过：为了截图给 5 个图层换字体，把用户 spec 的 title/footer 字体改掉了，
  且非法值会被 `normalizeLayer` 悄悄兜底成默认，看不出痕迹。）
  ⚠️ **用 DOM 试按钮时，click 与读取必须分两次调用**：同一个同步块里 React 还没重渲染，
  读到的是动作**之前**的旧 DOM，会误判成「按钮不存在」「清空没生效」。
  ⚠️ **面板关闭只是隐藏，React 树不卸载**（`makeMountedShell`；实测关开前后
  `[data-poster-studio-root]` 是同一个节点），所以内存态（变体批次等）跨开关存活，
  只有页面重载、或 `posterHosts` 租约把面板移交给另一个宿主实例才清 ——
  别以为「重开面板就没事了」。
  按图标找按钮也别用 `✕` 这种歧义文本（它同时是关闭面板、删图层、删版本三个按钮的图标），
  先确认当前在哪个标签页，或直接读结构定位。

## 改完必须跑（本地验收线，全绿才算完成）

```powershell
node build.cjs
node --check client.js; node --check index.js
node scripts/patch-semantics.test.mjs   # 图层语义单测 → ALL PASS
node scripts/host-api-smoke.mjs         # 宿主路由冒烟（临时 profile，不碰正式数据）→ ALL PASS
```

生效方式：改 client/资源/presets/templates → 重建 + 面板 **Ctrl+Shift+R**；改 `index.js` / `cordis.patch.yml` / `package.json`(含 `engines.dsh`) / `locale/` → **重启桌面端 DSH**；只改文档 → 无需任何动作。

在线自检（重启后可做，不猜）：宿主 `GET /poster-studio/spec` 返回 200、面板出图、图层行能展开；bundle 状态用 `plugin_manager` 看是否 refused；当前 DSH 版本用 `cordis_inspect` 的 `host / Runtime / getVersion`（须落在 `engines.dsh` 内）。

## 发版（全部由脚本代跑，别手工拼命令）

```powershell
$env:HTTPS_PROXY='http://127.0.0.1:10808'
# 1) 功能改动先提交：git add <你的路径>; git commit -m "fix: …（1.3.7）"
node scripts/release.mjs 1.3.7 --prepare    # 自动改 package.json version + 插入 CHANGELOG 骨架
# 2) 把 CHANGELOG 里的 TODO 换成本次真实变更（不许留 TODO、不要凭空编内容）
node scripts/release.mjs 1.3.7 --dry-run    # 预演，看清计划与告警
node scripts/release.mjs 1.3.7              # 提交+tag+推送+npm pack+gh release
# 只有 main/tag 已推、Release 没建成时：跳过前 5 步，只补打包与 gh release
node scripts/release.mjs 1.3.7 --resume
```

脚本自带全部校验（版本号必须三段且递增、tag 未占用、`engines.dsh` 合法、CHANGELOG 有该小节、工作区只含发布文件、构建与回归全过），末尾会打一行 `RESULT {json}` 与「该重启还是刷新」。**发到一半挂了别慌**：提交与推送是幂等的，tag 已存在就改用 `--resume`，别去删 tag。
版本号规则、老线热修、`1.3.4+1` 这种 build metadata 约定 → 见 [MAINTAINING.md](MAINTAINING.md) §0–§1、§5。
