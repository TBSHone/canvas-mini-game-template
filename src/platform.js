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
const memoryStore = new Map();

export const storage = {
  get(key, fallback = null) {
    try {
      if (platform === "wechat") { const value = wx.getStorageSync(key); return value === "" || value == null ? fallback : value; }
      if (platform === "douyin") { const value = tt.getStorageSync(key); return value === "" || value == null ? fallback : value; }
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return memoryStore.has(key) ? memoryStore.get(key) : fallback;
    }
  },
  set(key, value) {
    try {
      if (platform === "wechat") return wx.setStorageSync(key, value);
      if (platform === "douyin") return tt.setStorageSync(key, value);
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      memoryStore.set(key, value);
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
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && AC) audioCtx = new AC(); if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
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
