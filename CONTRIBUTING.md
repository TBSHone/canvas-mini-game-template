# Contributing

Thanks for your interest. This is a small, dependency-free template, so
contributions should stay small and focused.

## Ground rules

- No build step and no runtime dependencies. Plain ES modules only.
- All UI stays on the single canvas — no DOM widgets.
- Platform-specific APIs go behind `src/platform.js`, never scattered
  through game code.
- Keep the demo playable after every change.

## Before you open a pull request

1. Serve the folder (`python3 -m http.server 8000`) and play the demo:
   menu → game → pause → game over.
2. Check touch joystick, ATK button, and keyboard (WASD + Space).
3. Describe what changed and how you tested it.
