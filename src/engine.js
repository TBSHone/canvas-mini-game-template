// Minimal canvas engine: fixed design resolution scaled to fit any
// screen, scene switching without page reloads, and canvas-drawn UI
// widgets with hand-rolled hit-testing (no DOM UI at all).

import { Input } from "./input.js";
import { audio } from "./platform.js";

export const DESIGN_W = 960;
export const DESIGN_H = 540;

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new Input(canvas);
    this.scenes = new Map();
    this.scene = null;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.last = performance.now();
    this._resize();
    window.addEventListener("resize", () => this._resize());
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = Math.min(w / DESIGN_W, h / DESIGN_H);
    this.offsetX = (w - DESIGN_W * this.scale) / 2;
    this.offsetY = (h - DESIGN_H * this.scale) / 2;
    this.dpr = dpr;
    this.viewW = w;
    this.viewH = h;
  }

  // CSS-pixel point -> design coordinates.
  toDesign(p) {
    return {
      x: (p.x - this.offsetX) / this.scale,
      y: (p.y - this.offsetY) / this.scale,
    };
  }

  addScene(name, scene) {
    this.scenes.set(name, scene);
    scene.engine = this;
    return scene;
  }

  go(name, data) {
    this.scene = this.scenes.get(name);
    this.scene?.enter?.(data);
  }

  start(firstScene) {
    this.go(firstScene);
    const frame = (now) => {
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      const taps = this.input.takeTaps().map((t) => this.toDesign(t));
      if (taps.length) audio.unlock();
      this.scene?.update?.(dt, taps);
      this._draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  _draw() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "#10131c";
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    // Clip to the design area so scenes never paint into the letterbox.
    ctx.beginPath();
    ctx.rect(0, 0, DESIGN_W, DESIGN_H);
    ctx.clip();
    this.scene?.draw?.(ctx);
  }
}

// --- Canvas UI widgets ------------------------------------------------------
// Widgets are plain objects: {x, y, w, h, label, onTap}. Scenes keep a
// list per state and call hitTest() with the frame's taps.

export function button(x, y, w, h, label, onTap, opts = {}) {
  return { x, y, w, h, label, onTap, ...opts };
}

export function drawButton(ctx, b) {
  const r = b.radius ?? 14;
  ctx.save();
  if (b.disabled) ctx.globalAlpha = 0.45;
  ctx.fillStyle = b.bg ?? "rgba(38,48,74,0.92)";
  ctx.strokeStyle = b.border ?? "rgba(140,170,255,0.55)";
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, r);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = b.fg ?? "#eef2ff";
  ctx.font = `600 ${b.fontSize ?? 24}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.restore();
}

export function drawPanel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = "rgba(10,13,22,0.72)";
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
  ctx.fillStyle = "rgba(26,33,52,0.97)";
  ctx.strokeStyle = "rgba(140,170,255,0.4)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = "#eef2ff";
    ctx.font = "700 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, x + w / 2, y + 52);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Returns true if a tap hit any widget (topmost last-drawn wins).
// A disabled widget still blocks the tap, so it cannot fall through
// to a button underneath, but it does not fire or beep.
export function hitTest(widgets, taps) {
  for (const tap of taps) {
    for (let i = widgets.length - 1; i >= 0; i--) {
      const b = widgets[i];
      if (tap.x >= b.x && tap.x <= b.x + b.w && tap.y >= b.y && tap.y <= b.y + b.h) {
        if (!b.disabled) {
          audio.beep(660, 60, "sine", 0.04);
          b.onTap?.();
        }
        return true;
      }
    }
  }
  return false;
}
