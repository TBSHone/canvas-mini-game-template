# Changelog

## Unreleased

- Joystick deadzone: small thumb drift no longer moves the hero, and
  the remaining travel is rescaled so full deflection is still 1.
  Covered by test/input.test.js.
- Buttons now honour `disabled`: drawn dimmed, and a tap on one is
  blocked instead of firing it or falling through to a button
  underneath. Covered by test/engine.test.js.
- Fix stuck movement when the window loses focus mid-press: held keys
  and the joystick are now cleared on `blur` (keyup/pointerup never
  arrive in that case). Covered by test/input.test.js.
- Fix storage memory fallback: a write that throws (quota / private
  mode) is now readable back instead of being silently lost, a later
  successful write takes over again, and `storage.remove()` was added.
  Covered by `node --test` (test/platform.test.js).

- Fix storage fallback on WeChat/Douyin (`getStorageSync` returns `""`
  for a missing key) and resume a suspended WebAudio context on unlock.
- Added CONTRIBUTING guide, issue templates, and this changelog.
- README: status badges and live-demo instructions.

## 0.1.0 — 2026-12-15

- Initial release: single-canvas engine, scene manager, unified
  joystick/keyboard input, platform adapter (web / wx / tt stubs),
  and a playable slime-swinging demo with best-score saving.
