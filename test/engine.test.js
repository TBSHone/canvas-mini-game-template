import { test } from "node:test";
import assert from "node:assert/strict";
import { button, hitTest } from "../src/engine.js";

test("disabled button blocks the tap without firing", () => {
  let fired = 0;
  const under = button(0, 0, 100, 50, "Under", () => fired++);
  const top = button(0, 0, 100, 50, "Locked", () => fired++, { disabled: true });
  assert.equal(hitTest([under, top], [{ x: 50, y: 25 }]), true);
  assert.equal(fired, 0);
});

test("enabled topmost button still fires", () => {
  const calls = [];
  const under = button(0, 0, 100, 50, "Under", () => calls.push("under"));
  const top = button(0, 0, 100, 50, "Top", () => calls.push("top"));
  assert.equal(hitTest([under, top], [{ x: 50, y: 25 }]), true);
  assert.deepEqual(calls, ["top"]);
  assert.equal(hitTest([under, top], [{ x: 500, y: 25 }]), false);
});
