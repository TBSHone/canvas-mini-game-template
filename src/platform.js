// Platform adapter layer.
//
// One codebase, several hosts: plain web / TapTap H5 (both are just a
// browser), WeChat mini games (`wx`), and Douyin mini games (`tt`).
// Game code only talks to this module; each host gets a small shim for
// storage, audio, and asset loading. The wx/tt branches are interface
// stubs: they call the real host APIs when present and fall back to web
// behaviour otherwise, so the demo runs anywhere with no build step.

export function detectPlatform() {
  if (typeof wx !== "undefined" && wx.createCanvas) return "wechat";
  if (typeof tt !== "undefined" && tt.createCanvas) return "douyin";
  return "web"; // browsers, including TapTap H5 webview
}

export const platform = detectPlatform();

// --- Storage ---------------------------------------------------------------
// If the host store throws on write (quota, private mode, disabled
// storage), the value is kept in memory for the rest of the session.
// Keys that fell back are tracked so get() reads the in-memory copy
// instead of the host store (which would return null / a stale value
// and silently lose the write). A later successful write clears the
// fallback, so the host store becomes authoritative again.
const memoryStore = new Map();
const memoryOnlyKeys = new Set();

export const storage = {
  get(key, fallback = null) {
    if (memoryOnlyKeys.has(key)) {
      return memoryStore.has(key) ? memoryStore.get(key) : fallback;
    }
    try {
      // wx/tt getStorageSync returns "" for a missing key, not null.
      if (platform === "wechat" || platform === "douyin") {
        const host = platform === "wechat" ? wx : tt;
        const value = host.getStorageSync(key);
        return value === "" || value == null ? fallback : value;
      }
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return memoryStore.has(key) ? memoryStore.get(key) : fallback;
    }
  },
  set(key, value) {
    try {
      if (platform === "wechat") wx.setStorageSync(key, value);
      else if (platform === "douyin") tt.setStorageSync(key, value);
      else localStorage.setItem(key, JSON.stringify(value));
      memoryStore.delete(key);
      memoryOnlyKeys.delete(key);
    } catch {
      memoryStore.set(key, value);
      memoryOnlyKeys.add(key);
    }
  },
  remove(key) {
    memoryStore.delete(key);
    memoryOnlyKeys.delete(key);
    try {
      if (platform === "wechat") wx.removeStorageSync(key);
      else if (platform === "douyin") tt.removeStorageSync(key);
      else localStorage.removeItem(key);
    } catch {
      // Already cleared from memory; nothing else we can do.
    }
  },
};

// --- Audio -----------------------------------------------------------------
// Tiny WebAudio synth for UI/game blips on web; on wx/tt this is where you
// would create InnerAudioContext instances for bundled sound files.
let audioCtx = null;

export const audio = {
  unlock() {
    if (platform !== "web") return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    // Browsers may create the context suspended until a user gesture.
    if (audioCtx?.state === "suspended") audioCtx.resume();
  },
  beep(freq = 440, ms = 80, type = "sine", gain = 0.05) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000);
  },
};

// --- Assets ----------------------------------------------------------------
// Promise-based loaders. On wx/tt, swap the Image constructor for the
// host's createImage(); the call sites stay identical.
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img =
      platform === "wechat" ? wx.createImage()
      : platform === "douyin" ? tt.createImage()
      : new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function loadJSON(src) {
  return fetch(src).then((r) => {
    if (!r.ok) throw new Error(`loadJSON ${src}: ${r.status}`);
    return r.json();
  });
}
