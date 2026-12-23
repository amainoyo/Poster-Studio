# 维护流程（MAINTAINING）

> 面向接手的开发者与 AI 会话：本地代码变更后，**提交到哪、版本号怎么走、怎么发版、怎么验**。
>
> For maintainers: where to commit, how to number releases, how to ship, and how to verify.
> 日常发布一条命令：`node scripts/release.mjs <版本号> --dry-run` → 再去掉 `--dry-run`。
>
> 本项目另有 [AGENTS.md](AGENTS.md)：给接手的 AI 会话自动加载的**速览版**（硬约束 + 验收线 + 发版三步）。人和 AI 都要守同一套规矩，改流程时**两个文件一起改**。

---

## 0. 版本线地图（先看清自己在哪条线上）

```
main            ── v1.3.3 ── v1.3.4 ── v1.3.5 ── v1.3.6        ← 唯一日常开发线
                   │          │          │
release/1.3.3 ─────┘          │          │     React 18 自带；engines.dsh >=0.2.0
release/1.3.4 ────────────────┘          │     宿主 React 19；engines.dsh >=0.2.0
release/1.3.5 ───────────────────────────┘     宿主 React 19；engines.dsh >=0.2.0
```

| 线 | 面向的 DSH | 谁该用 |
|---|---|---|
| **main**（当前 1.3.6） | `>=0.2.3-alpha.4 <0.4.0-0` | 绝大多数人，包括开发 |
| `release/1.3.3` | `>=0.2.0` | 还在 DSH 0.2.0 – 0.2.3-alpha.3 的老用户（这条线自带 React 18，不与宿主 React 19 冲突） |
| `release/1.3.4` / `release/1.3.5` | 实际需 `>=0.2.3-alpha.4`（manifest 未收紧） | 已经装了这两版、只想要缺陷修复的老用户 |

**规则**

- 功能与新修复**只进 main**。
- 老线**只 cherry-pick**，**绝不 merge、绝不 rebase main**（把老线 merge 回 main 会把 1.3.5 之前的旧 `normalizeLayer` 写法倒灌回去）。
- 每条线的 `package.json` 版本号**不互相覆盖**：main 独占 `1.3.x` 递增号段；老线原则上**只更源码不发版**。
- `tag` 与 GitHub Release 只打在 main 的提交上（现存 v1.3.3–v1.3.6 全部在 main 上，正是这个约定）。
- 老线确实必须发版时：用 build metadata，如 `1.3.4+1`（npm 接受、且大于 `1.3.4`），Release 标题注明 `(line 1.3.4)`。**不要**用 `1.3.4.1`（npm 拒四段）或 `1.3.4-1`（semver 视作比 1.3.4 更旧的预发布）。

## 1. 版本号规则（main）

| 改动性质 | 版本 |
|---|---|
| 修 bug，外部行为不变 | patch：`1.3.7`、`1.3.8` … |
| 新增工具参数 / 新图层字段 / 新面板能力（向后兼容） | minor：`1.4.0`，**同时更新 README 的「版本线适配 DSH」表** |
| 破坏兼容（字段改名、spec 结构变化、`engines.dsh` 收紧到甩掉现有用户） | major：`2.0.0` |

- `package.json` 的 `version`、`CHANGELOG.md` 的 `## [<版本>]` 小节、tag `v<版本>`、Release 标题 —— **四处同名同值**，发版脚本会校验前三处。
- 提交标题带版本后缀，沿用现有风格：`fix: 图层字段缺失时不再让整次工具调用失败（1.3.5）`。

## 2. 日常发布

### 2.1 用脚本（推荐）

```powershell
cd <仓库根>
$env:HTTPS_PROXY='http://127.0.0.1:10808'   # 本机直连 GitHub 需要

# 1) 先写代码并提交（feat/fix，见 §5 的"功能改动单独提交"）
# 2) 备好发布前置文件：自动改 package.json 的 version + 插入 CHANGELOG 骨架（TODO 待填）
node scripts/release.mjs 1.3.7 --prepare
# 3) 把 CHANGELOG 的 TODO 换成本次真实变更（不许留 TODO，也不要凭空编）
# 4) 预演（不写不推，会打 RESULT {json}）
node scripts/release.mjs 1.3.7 --dry-run
# 5) 正式发
node scripts/release.mjs 1.3.7
# 6) 只有第 6/7 步挂了（main 与 tag 已推、Release 没建成）时才用：跳过提交与推送，只补 npm pack + gh release
node scripts/release.mjs 1.3.7 --resume
```

脚本依次做：同步远端 → 校验（分支/ahead-behind、版本号格式与递增、tag 未占用、`engines.dsh` 合法、CHANGELOG 有该小节、工作区只含发布文件）→ `node build.cjs` + `node --check` + 两个回归脚本 → `chore: release <版本>` 提交 → 附注 tag → 推 `main` 与 tag → `npm pack` 到 `temp/` → `gh release create`（正文默认取 CHANGELOG 该版本小节 + Full Changelog 链接）→ 打印装完后该重启还是该刷新。**中途失败就修脚本重跑**：提交与推送幂等（已推的会跳过），tag 已存在时用 `--resume` 从第 6 步续跑。

选项：`--notes <文件>` 自带正文；`--dry-run` 只检查；`--skip-checks` 跳过构建与回归（不建议）；`--prepare` 只写前置文件；`--resume` 从打包步续跑。

> 生效判定有个细节：release 提交里 `package.json` **只动 version** 时不算 Host 改动，提示只会是「面板刷新」；只有 `engines.dsh` 等字段变了才提示重启。

### 2.2 手工等价步骤（脚本不可用时）

```powershell
git status                       # 只 add 自己改过的路径
node build.cjs; node --check client.js; node --check index.js
node scripts/patch-semantics.test.mjs
node scripts/host-api-smoke.mjs
git add <paths>; git commit -m "fix: …（1.3.7）"
# 改 package.json version + CHANGELOG.md，再提交 chore: release 1.3.7
git push origin main
git tag -a v1.3.7 -m v1.3.7; git push origin v1.3.7
npm pack --pack-destination temp
gh release create v1.3.7 temp\oyang-dsh-poster-studio-1.3.7.tgz --title v1.3.7 --target main --notes-file temp\NOTES-1.3.7.md
```

**不要提交构建产物**：`client.js` 与 `temp/` 已在 `.gitignore`，任何人 `node build.cjs` 都能从源码复现同一个产物。

## 3. 这个仓库最容易翻车的地方：新图层字段要**四处**到位

新增一个图层字段（例：`shape`），必须同时落在：

1. `index.js` 的 `normalizeLayer` —— **必须给具体兜底值**。兜底值本身若是 `undefined`，工具结果就不是无损序列化 JSON，宿主直接拒收返回（1.3.5 修的就是这个）
2. `poster_design` **输入** schema
3. `poster_design` **输出** schema —— 它是 `additionalProperties: false`，漏声明字段会让**每次调用**都以返回校验失败告终（`sizeOverrides` 那次就这样）
4. `src/client.template.js` 的 `mergeSpec` 透传

然后给 `scripts/patch-semantics.test.mjs` 补一条断言（现 18 项），把这条约束变成回归网的一部分。

其余硬约束见 README「实现要点」，其中三条最容易忘：

- 图层 patch 语义三端统一：按 id 就地合并（未列出的层保留）、`remove:[id]`、`replace:true` 整体替换
- `connection.requestRejection` 之前必须能力探测（旧版 Host 没有）
- React 19 由宿主模块表提供，插件不再自带副本（自带会被 `Minified React error #525` 拒）

## 4. 改了东西要做什么才能看到效果

| 改动 | 生效方式 |
|---|---|
| `src/client.template.js`、`assets/`、`presets/`、`templates/` | `node build.cjs` + 面板 **Ctrl+Shift+R** |
| `index.js`、`cordis.patch.yml`、`package.json`（含 `engines.dsh`）、`locale/` | **重启桌面端 DSH**（工具与路由在启动时注册） |
| 只改 `README.md` / `CHANGELOG.md` / `MAINTAINING.md` | 什么都不用 |

安装方式若是指向本目录的 `link:`（开发机常见），**拉代码 + 重建就是更新**，但 Host 代码只能靠重启换掉；`npm pack` 出的 tgz 则供外部用户安装。

## 5. 老线热修

```powershell
git fetch origin
git checkout -b hotfix/1.3.4 origin/release/1.3.4
git cherry-pick <main 上的提交>          # 只 cherry-pick
node build.cjs; node scripts/patch-semantics.test.mjs
git push origin HEAD:release/1.3.4
git checkout main
```

老线默认不发版；确需发版见 §0 的 build metadata 约定（`1.3.4+1`），且**不要**跑 `scripts/release.mjs`（它只服务 main）。

## 6. 红线

- 这仓库**多个 AI 会话会并行提交**：动手前后都 `git status`，只 `git add` 自己改过的路径；**禁止** `git add -A`、`git checkout .`、`git reset --hard`、`git push --force`
- 已推送的错用 `git revert`（历史是公开的，别的会话可能已经基于它工作）
- 代理：`git push` / `gh` 前要 `$env:HTTPS_PROXY='http://127.0.0.1:10808'`
- `git push` 在这台机器上常见退出码 1 的假失败：认 stderr 里的 `old..new  main -> main` 判定成功
- PowerShell 5.1 写文件会带 UTF-16 BOM，文本处理一律用 node
- 不要动用户运行时数据 `~/.dsh/poster-studio/`（spec.json / versions / palettes 是用户作品）

## 7. 每次发布后的自检清单

1. `git status` 干净，`git log --oneline -3` 是 release 提交
2. `git rev-list --left-right --count HEAD...origin/main` = `0 0`
3. `git ls-remote --tags origin` 里有新 tag
4. Release 页面有 `<name>-<版本>.tgz`，正文与 CHANGELOG 一致
5. 装 tgz（或 link 目录）→ 按 §4 重启/刷新 → 宿主路由 `GET /poster-studio/spec` 返回 200、面板能出图、图层行能展开
6. 若动了 `engines.dsh`：确认目标 DSH 版本仍在范围内（`plugin_manager` 的 bundle 行没有 refused）
