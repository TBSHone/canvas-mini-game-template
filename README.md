# Canvas Mini Game Template

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![No dependencies](https://img.shields.io/badge/dependencies-none-blue)
![Canvas](https://img.shields.io/badge/UI-single--canvas-orange)

[English](#english) · [中文](#中文)

A tiny, dependency-free template for 2D mini games that draw **everything
on one canvas** — HUD, buttons, dialogs, joystick — with hand-rolled
touch hit-testing. One codebase runs in a plain browser / TapTap H5
today, with adapter stubs ready for WeChat and Douyin mini games.

Repository: https://github.com/TBSHone/canvas-mini-game-template

**Try it:** clone, run `python3 -m http.server 8000`, open http://localhost:8000 — menu, joystick demo, pause and game-over scenes included.

![Menu](docs/menu.png)
![Gameplay](docs/gameplay.png)

---

## English

### Why

Mini-game platforms (TapTap H5, WeChat, Douyin) share one constraint:
your UI cannot rely on the DOM. This template keeps the whole game —
menus, HUD, pause dialogs, virtual joystick — on a single `<canvas>`,
switches scenes without page reloads, and isolates every
platform-specific API behind one small adapter module. No build step,
no dependencies, no image assets: the demo is drawn entirely with code.

### Features

- **Single-canvas UI** — buttons, panels, HP bar, score, dialogs, all
  canvas-drawn with custom pointer hit-testing (`src/engine.js`)
- **Scene manager** — menu → game → pause → game over, no reloads
- **Unified input** — virtual joystick (touch/mouse), WASD/arrows,
  Space/J to attack, P/Esc to pause (`src/input.js`)
- **Platform adapter** — storage, audio blips, and asset loaders behind
  one interface; web implementation included, `wx` / `tt` branches call
  the host APIs when present (`src/platform.js`)
- **Fixed design resolution** (960×540) letterboxed to any screen,
  DPR-aware rendering
- **Playable demo** — move, swing at slimes, score, best-score saving

### Quick start

```bash
# any static server works; ES modules need http(s), not file://
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` through your editor's live-server. Controls:
drag on the left half of the screen for the joystick, tap **ATK** to
swing; on desktop use WASD/arrows + Space.

### Project layout

```
index.html        entry page (one canvas, no DOM UI)
src/
  main.js         wires engine + demo scene
  engine.js       render loop, scaling, scenes, canvas UI widgets
  input.js        joystick + keyboard + tap queue
  platform.js     storage / audio / asset adapter (web, wx, tt)
  demo.js         the playable demo scene (replace with your game)
test/             node --test (no dependencies)
```

### Platform notes

| Host | Status |
| --- | --- |
| Browser / TapTap H5 | Works as-is (it's just a web page) |
| WeChat mini game | Adapter stubs call `wx.*` storage/image APIs; create the canvas via `wx.createCanvas()` in your entry and pass it to `Engine` |
| Douyin mini game | Same, via `tt.*` |

Storage falls back to `localStorage`, then to memory, so the demo never
crashes on an unknown host. Audio uses a tiny WebAudio synth on web;
swap in `InnerAudioContext` files on wx/tt inside `platform.js`.

### License

MIT — see [LICENSE](LICENSE).

---

## 中文

### 这是什么

一个零依赖的 2D 小游戏模板：**所有界面都画在一块画布上**——
HUD、按钮、弹窗、虚拟摇杆全部画布绘制，自己做触控命中；
场景切换不刷新页面。一套代码先跑浏览器 / TapTap H5，
微信、抖音小游戏的接口在适配层里留好了桩。无构建步骤、
无第三方依赖、无图片素材，演示场景全部代码绘制。

仓库地址：https://github.com/TBSHone/canvas-mini-game-template

### 特性

- **单画布 UI**：按钮、面板、血条、分数、弹窗全画布绘制，
  自研指针命中检测（`src/engine.js`）
- **场景管理**：主菜单 → 游戏 → 暂停弹窗 → 结算，不刷新页面
- **统一输入**：虚拟摇杆（触摸/鼠标）、WASD/方向键、
  空格/J 攻击、P/Esc 暂停（`src/input.js`）
- **平台适配层**：存储、音效、资源加载统一接口；
  web 已实现，`wx` / `tt` 分支在宿主存在时调用宿主 API
  （`src/platform.js`）
- **固定设计分辨率** 960×540，任意屏幕等比适配，支持高清屏
- **可玩演示**：移动、挥砍史莱姆、计分、最高分存档

### 快速开始

```bash
# ES 模块需要 http(s)，不能直接 file:// 打开
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

操作：屏幕左半边拖动是摇杆，点 **ATK** 挥砍；
电脑上用 WASD/方向键移动、空格攻击。

### 目录结构

```
index.html        入口页（一块画布，无 DOM 界面）
src/
  main.js         组装引擎与演示场景
  engine.js       主循环、缩放适配、场景、画布 UI 组件
  input.js        摇杆 + 键盘 + 点击队列
  platform.js     存储/音频/资源适配层（web、wx、tt）
  demo.js         可玩演示场景（换成你自己的游戏）
test/             node --test（零依赖）
```

### 平台说明

| 宿主 | 状态 |
| --- | --- |
| 浏览器 / TapTap H5 | 开箱即用（就是普通网页） |
| 微信小游戏 | 适配层已接 `wx.*` 存储/图片 API；入口用 `wx.createCanvas()` 建画布传给 `Engine` |
| 抖音小游戏 | 同上，走 `tt.*` |

存储依次回退到 `localStorage`、内存，未知宿主也不会崩。
web 音效是 WebAudio 合成的小提示音；wx/tt 上在
`platform.js` 里换成 `InnerAudioContext` 播放音频文件即可。

### 许可证

MIT，见 [LICENSE](LICENSE)。
