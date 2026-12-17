# Changelog

## Unreleased

- Fixed storage fallback on WeChat/Douyin (a missing key returns an empty string, not null) and made WebAudio unlock resume a suspended context; removed the outdated "reserved" repository labels from README.
- Added CONTRIBUTING guide, issue templates, and this changelog.
- README: status badges and live-demo instructions.

## 0.1.0 — 2026-12-15

- Initial release: single-canvas engine, scene manager, unified
  joystick/keyboard input, platform adapter (web / wx / tt stubs),
  and a playable slime-swinging demo with best-score saving.
