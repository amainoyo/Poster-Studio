# Changelog

All notable changes to `@oyang/dsh-poster-studio` are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

English | [中文](#中文)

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

[1.3.3]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.3
[1.3.2]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.2
[1.3.1]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.1
[1.3.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.3.0
[1.2.1]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.2.1
[1.2.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.2.0
[1.1.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.1.0
[1.0.0]: https://github.com/amainoyo/Poster-Studio/releases/tag/v1.0.0
