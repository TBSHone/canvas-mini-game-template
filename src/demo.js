// Demo scene: everything is drawn with code (no image assets).
// A hero moves with the virtual joystick / WASD, slimes drift in and
// chase the hero, and the ATK button (or Space / J) swings an arc.
// Menu -> game -> pause dialog -> game over, all on one canvas.

import { DESIGN_W, DESIGN_H, button, drawButton, drawPanel, hitTest, roundRect } from "./engine.js";
import { audio, storage } from "./platform.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class DemoScene {
  enter() {
    this.state = "menu"; // menu | playing | paused | over
    this.best = storage.get("bestScore", 0);
    this.reset();
  }

  reset() {
    this.hero = { x: DESIGN_W / 2, y: DESIGN_H / 2, r: 22, hp: 100, face: 1, swing: 0, hurtCd: 0 };
    this.enemies = [];
    this.particles = [];
    this.score = 0;
    this.time = 0;
    this.spawnT = 0;
    this.atkCd = 0;
  }

  buttons() {
    if (this.state === "menu") {
      return [button(DESIGN_W / 2 - 130, 330, 260, 64, "▶  START", () => {
        this.reset();
        this.state = "playing";
      })];
    }
    if (this.state === "playing") {
      return [
        button(DESIGN_W - 76, 16, 60, 48, "❚❚", () => { this.state = "paused"; }, { fontSize: 20 }),
        button(DESIGN_W - 150, DESIGN_H - 150, 118, 118, "ATK", () => this.attack(),
          { radius: 59, fontSize: 30, bg: "rgba(150,52,52,0.9)", border: "rgba(255,170,150,0.7)" }),
      ];
    }
    if (this.state === "paused") {
      return [
        button(DESIGN_W / 2 - 120, 250, 240, 58, "Resume", () => { this.state = "playing"; }),
        button(DESIGN_W / 2 - 120, 326, 240, 58, "Restart", () => { this.reset(); this.state = "playing"; }),
        button(DESIGN_W / 2 - 120, 402, 240, 58, "Menu", () => { this.state = "menu"; }),
      ];
    }
    // over
    return [
      button(DESIGN_W / 2 - 120, 340, 240, 58, "Retry", () => { this.reset(); this.state = "playing"; }),
      button(DESIGN_W / 2 - 120, 414, 240, 58, "Menu", () => { this.state = "menu"; }),
    ];
  }

  attack() {
    if (this.state !== "playing" || this.atkCd > 0) return;
    this.atkCd = 0.35;
    this.hero.swing = 0.18;
    audio.beep(220, 70, "square", 0.03);
    const { x, y, face } = this.hero;
    for (const e of this.enemies) {
      const dx = e.x - x;
      const dy = e.y - y;
      if (Math.hypot(dx, dy) < 120 && Math.sign(dx || face) === face) {
        e.hp -= 1;
        e.kx = face * 260;
        this.burst(e.x, e.y, "#ffd166", 8);
      }
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 160;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, color });
    }
  }

  update(dt, taps) {
    const btns = this.buttons();
    hitTest(btns, taps);
    if (this.state !== "playing") return;

    const input = this.engine.input;
    if (input.pressed(" ") || input.pressed("j")) this.attack();
    if (input.pressed("p") || input.pressed("escape")) this.state = "paused";

    this.time += dt;
    this.atkCd = Math.max(0, this.atkCd - dt);
    this.hero.swing = Math.max(0, this.hero.swing - dt);
    this.hero.hurtCd = Math.max(0, this.hero.hurtCd - dt);

    const axis = input.axis();
    const speed = 300;
    this.hero.x = clamp(this.hero.x + axis.x * speed * dt, 30, DESIGN_W - 30);
    this.hero.y = clamp(this.hero.y + axis.y * speed * dt, 70, DESIGN_H - 30);
    if (Math.abs(axis.x) > 0.1) this.hero.face = Math.sign(axis.x);

    // Spawn slimes from the edges, a little faster over time.
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = Math.max(0.7, 1.8 - this.time * 0.02);
      const side = Math.floor(Math.random() * 4);
      const pos = [
        { x: Math.random() * DESIGN_W, y: -30 },
        { x: Math.random() * DESIGN_W, y: DESIGN_H + 30 },
        { x: -30, y: Math.random() * DESIGN_H },
        { x: DESIGN_W + 30, y: Math.random() * DESIGN_H },
      ][side];
      this.enemies.push({ ...pos, r: 20, hp: 2, kx: 0, wobble: Math.random() * 9 });
    }

    for (const e of this.enemies) {
      const dx = this.hero.x - e.x;
      const dy = this.hero.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 85 + Math.min(60, this.time * 1.2);
      e.x += ((dx / d) * sp + e.kx) * dt;
      e.y += (dy / d) * sp * dt;
      e.kx *= Math.pow(0.001, dt);
      e.wobble += dt * 6;
      if (d < e.r + this.hero.r && this.hero.hurtCd <= 0) {
        this.hero.hp -= 12;
        this.hero.hurtCd = 0.7;
        this.burst(this.hero.x, this.hero.y, "#ff6b6b", 10);
        audio.beep(140, 120, "sawtooth", 0.05);
        if (this.hero.hp <= 0) {
          this.state = "over";
          if (this.score > this.best) {
            this.best = this.score;
            storage.set("bestScore", this.best);
          }
        }
      }
    }
    const before = this.enemies.length;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.score += (before - this.enemies.length) * 10;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx) {
    // Background: soft gradient + grid, all code-drawn.
    const g = ctx.createLinearGradient(0, 0, 0, DESIGN_H);
    g.addColorStop(0, "#1b2440");
    g.addColorStop(1, "#12182b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
    ctx.strokeStyle = "rgba(120,150,220,0.12)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= DESIGN_W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, DESIGN_H); ctx.stroke(); }
    for (let y = 0; y <= DESIGN_H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(DESIGN_W, y); ctx.stroke(); }

    if (this.state !== "menu") {
      for (const e of this.enemies) this.drawSlime(ctx, e);
      this.drawHero(ctx);
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / 0.45);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      this.drawHUD(ctx);
      this.drawStick(ctx);
    }

    for (const b of this.buttons()) {
      if (this.state === "paused" || this.state === "over") continue; // drawn over panel below
      drawButton(ctx, b);
    }

    if (this.state === "menu") this.drawMenu(ctx);
    if (this.state === "paused") {
      drawPanel(ctx, DESIGN_W / 2 - 190, 130, 380, 360, "Paused");
      for (const b of this.buttons()) drawButton(ctx, b);
    }
    if (this.state === "over") {
      drawPanel(ctx, DESIGN_W / 2 - 210, 110, 420, 400, "Game Over");
      ctx.fillStyle = "#eef2ff";
      ctx.font = "600 30px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Score  ${this.score}`, DESIGN_W / 2, 240);
      ctx.font = "500 24px system-ui, sans-serif";
      ctx.fillStyle = "#aebadd";
      ctx.fillText(`Best  ${this.best}`, DESIGN_W / 2, 284);
      for (const b of this.buttons()) drawButton(ctx, b);
    }
  }

  drawMenu(ctx) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#eef2ff";
    ctx.font = "800 56px system-ui, sans-serif";
    ctx.fillText("Canvas Mini Game", DESIGN_W / 2, 170);
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.fillStyle = "#8fb0ff";
    ctx.fillText("T E M P L A T E", DESIGN_W / 2, 222);
    ctx.font = "500 22px system-ui, sans-serif";
    ctx.fillStyle = "#aebadd";
    ctx.fillText("Joystick / WASD to move · ATK button / Space to swing", DESIGN_W / 2, 282);
    if (this.best > 0) ctx.fillText(`Best score: ${this.best}`, DESIGN_W / 2, 452);
  }

  drawHUD(ctx) {
    ctx.save();
    // HP bar
    ctx.fillStyle = "rgba(10,13,22,0.6)";
    roundRect(ctx, 18, 16, 260, 30, 10);
    ctx.fill();
    ctx.fillStyle = this.hero.hp > 35 ? "#51cf66" : "#ff6b6b";
    roundRect(ctx, 22, 20, 252 * clamp(this.hero.hp, 0, 100) / 100, 22, 8);
    ctx.fill();
    ctx.fillStyle = "#eef2ff";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`HP ${Math.max(0, Math.ceil(this.hero.hp))}`, 34, 32);
    ctx.textAlign = "center";
    ctx.font = "700 28px system-ui, sans-serif";
    ctx.fillText(`${this.score}`, DESIGN_W / 2, 32);
    ctx.restore();
  }

  drawStick(ctx) {
    const s = this.engine.input.stick;
    if (!s.active) return;
    // Convert stick (CSS px) into design coords for drawing.
    const base = this.engine.toDesign({ x: s.baseX, y: s.baseY });
    ctx.save();
    ctx.fillStyle = "rgba(160,185,255,0.14)";
    ctx.strokeStyle = "rgba(160,185,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(base.x, base.y, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(190,210,255,0.75)";
    ctx.beginPath();
    ctx.arc(base.x + s.dx * 44, base.y + s.dy * 44, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHero(ctx) {
    const h = this.hero;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.hurtCd > 0 && Math.floor(h.hurtCd * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, h.r - 2, h.r * 0.9, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = "#4dabf7";
    ctx.beginPath();
    ctx.arc(0, 0, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath();
    ctx.arc(h.face * 6, -4, 13, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = "#14213d";
    ctx.beginPath();
    ctx.arc(h.face * 10, -6, 3, 0, Math.PI * 2);
    ctx.arc(h.face * 2, -6, 3, 0, Math.PI * 2);
    ctx.fill();
    // Sword swing arc
    if (h.swing > 0) {
      const t = 1 - h.swing / 0.18;
      const ang = h.face * (-1.1 + t * 2.0);
      ctx.strokeStyle = "rgba(255,236,170,0.9)";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 26, Math.sin(ang) * 26);
      ctx.lineTo(Math.cos(ang) * 92, Math.sin(ang) * 92);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSlime(ctx, e) {
    const squash = 1 + Math.sin(e.wobble) * 0.12;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(squash, 2 - squash > 0 ? 1 / squash : 1);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, e.r - 2, e.r * 0.85, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = e.hp > 1 ? "#69db7c" : "#b2f2bb";
    ctx.beginPath();
    ctx.arc(0, 0, e.r, Math.PI, 0);
    ctx.quadraticCurveTo(e.r, e.r * 0.8, 0, e.r * 0.8);
    ctx.quadraticCurveTo(-e.r, e.r * 0.8, -e.r, 0);
    ctx.fill();
    ctx.fillStyle = "#123524";
    ctx.beginPath();
    ctx.arc(-7, -4, 3, 0, Math.PI * 2);
    ctx.arc(7, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
