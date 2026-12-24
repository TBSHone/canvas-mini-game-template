// Unified input: virtual joystick (touch/mouse), keyboard, and pointer
// taps for canvas-drawn UI. Everything is tracked in CSS pixels relative
// to the canvas; the engine converts to design coordinates.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointers = new Map(); // id -> {x, y, startX, startY, role}
    this.taps = [];            // queued {x, y} for UI hit-testing
    this.stick = { active: false, id: null, baseX: 0, baseY: 0, dx: 0, dy: 0 };
    this._bind();
  }

  _pos(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  _bind() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture?.(e.pointerId);
      const p = this._pos(e);
      // Left half of the screen drives the joystick; taps anywhere are
      // also queued so UI buttons can claim them first (see engine).
      const role = p.x < c.clientWidth * 0.5 && !this.stick.active ? "stick" : "tap";
      this.pointers.set(e.pointerId, { ...p, startX: p.x, startY: p.y, role });
      if (role === "stick") {
        this.stick = { active: true, id: e.pointerId, baseX: p.x, baseY: p.y, dx: 0, dy: 0 };
      }
      this.taps.push({ ...p, id: e.pointerId });
    });
    c.addEventListener("pointermove", (e) => {
      const rec = this.pointers.get(e.pointerId);
      if (!rec) return;
      const p = this._pos(e);
      rec.x = p.x; rec.y = p.y;
      if (this.stick.active && this.stick.id === e.pointerId) {
        const max = 56;
        let dx = p.x - this.stick.baseX;
        let dy = p.y - this.stick.baseY;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
        this.stick.dx = dx / max;
        this.stick.dy = dy / max;
      }
    });
    const release = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.stick.id === e.pointerId) {
        this.stick = { active: false, id: null, baseX: 0, baseY: 0, dx: 0, dy: 0 };
      }
    };
    c.addEventListener("pointerup", release);
    c.addEventListener("pointercancel", release);

    window.addEventListener("keydown", (e) => {
      this.keys.add(e.key.toLowerCase());
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    // If the window loses focus mid-press, keyup/pointerup never
    // arrive and movement would stick on. Drop all held input.
    window.addEventListener("blur", () => this.reset());
  }

  reset() {
    this.keys.clear();
    this.pointers.clear();
    this.taps = [];
    this.stick = { active: false, id: null, baseX: 0, baseY: 0, dx: 0, dy: 0 };
  }

  // Movement vector in [-1, 1]^2 from joystick or WASD/arrows.
  // The stick gets a small deadzone (rescaled, so full deflection is
  // still 1) so a resting thumb does not make the hero drift.
  axis() {
    let x = this.stick.dx;
    let y = this.stick.dy;
    const stickLen = Math.hypot(x, y);
    const deadzone = 0.12;
    if (stickLen <= deadzone) {
      x = 0;
      y = 0;
    } else {
      const scaled = (stickLen - deadzone) / (1 - deadzone) / stickLen;
      x *= scaled;
      y *= scaled;
    }
    const k = this.keys;
    if (k.has("a") || k.has("arrowleft")) x -= 1;
    if (k.has("d") || k.has("arrowright")) x += 1;
    if (k.has("w") || k.has("arrowup")) y -= 1;
    if (k.has("s") || k.has("arrowdown")) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  pressed(key) {
    return this.keys.has(key);
  }

  // Drain queued taps (called once per frame by the engine).
  takeTaps() {
    const t = this.taps;
    this.taps = [];
    return t;
  }
}
