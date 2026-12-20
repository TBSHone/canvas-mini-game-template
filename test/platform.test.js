// Storage adapter tests. Run with: node --test
// No dependencies; uses Node's built-in test runner. The platform
// module reads the global `localStorage` at call time, so each test
// installs its own fake host store.
import { test } from "node:test";
import assert from "node:assert/strict";
import { storage } from "../src/platform.js";

function fakeLocalStorage({ failWrites = false } = {}) {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      if (failWrites) throw new Error("QuotaExceededError");
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  };
}

test("round-trips values through localStorage as JSON", () => {
  globalThis.localStorage = fakeLocalStorage();
  storage.set("bestScore", 120);
  assert.equal(storage.get("bestScore", 0), 120);
  storage.set("prefs", { muted: true });
  assert.deepEqual(storage.get("prefs"), { muted: true });
});

test("missing key returns the fallback", () => {
  globalThis.localStorage = fakeLocalStorage();
  assert.equal(storage.get("nope", 7), 7);
  assert.equal(storage.get("nope"), null);
});

test("write that throws (quota/private mode) is still readable", () => {
  // Regression: set() fell back to memory, but get() re-read the host
  // store, got null, and silently lost the value.
  globalThis.localStorage = fakeLocalStorage({ failWrites: true });
  storage.set("bestScore", 55);
  assert.equal(storage.get("bestScore", 0), 55);
});

test("memory fallback does not shadow a later successful write", () => {
  const broken = fakeLocalStorage({ failWrites: true });
  globalThis.localStorage = broken;
  storage.set("k", "memory");
  assert.equal(storage.get("k"), "memory");

  globalThis.localStorage = fakeLocalStorage();
  storage.set("k", "host");
  assert.equal(storage.get("k"), "host");
});

test("remove clears host and memory copies", () => {
  globalThis.localStorage = fakeLocalStorage();
  storage.set("k", 1);
  storage.remove("k");
  assert.equal(storage.get("k", "gone"), "gone");

  globalThis.localStorage = fakeLocalStorage({ failWrites: true });
  storage.set("k", 2);
  storage.remove("k");
  assert.equal(storage.get("k", "gone"), "gone");
});
