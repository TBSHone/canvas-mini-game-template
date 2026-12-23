import { test } from "node:test";
import assert from "node:assert/strict";

// Minimal DOM stubs: Input only needs addEventListener on the canvas
// and window, plus clientWidth / getBoundingClientRect on the canvas.
function makeInput() {
  const handlers = { canvas: {}, window: {} };
  const canvas = {
    clientWidth: 800,
    addEventListener: (type, fn) => { handlers.canvas[type] = fn; },
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture: () => {},
  };
  globalThis.window = {
    addEventListener: (type, fn) => { handlers.window[type] = fn; },
  };
  return { canvas, handlers };
}

const { Input } = await import("../src/input.js");

test("window blur clears held keys so movement does not stick", () => {
  const { canvas, handlers } = makeInput();
  const input = new Input(canvas);
  handlers.window.keydown({ key: "d", preventDefault: () => {} });
  assert.deepEqual(input.axis(), { x: 1, y: 0 });
  handlers.window.blur();
  assert.deepEqual(input.axis(), { x: 0, y: 0 });
  assert.equal(input.pressed("d"), false);
});

test("window blur releases an active joystick", () => {
  const { canvas, handlers } = makeInput();
  const input = new Input(canvas);
  handlers.canvas.pointerdown({ pointerId: 1, clientX: 100, clientY: 100 });
  handlers.canvas.pointermove({ pointerId: 1, clientX: 156, clientY: 100 });
  assert.equal(input.stick.active, true);
  assert.equal(input.axis().x, 1);
  handlers.window.blur();
  assert.equal(input.stick.active, false);
  assert.deepEqual(input.axis(), { x: 0, y: 0 });
});
