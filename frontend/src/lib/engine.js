// Custom 2D physics engine for the arena
import { initWeapon, updateWeapons, drawWeapon, drawProjectiles } from "./weapons";
import { MAPS, HAZARDS, mapSegments, pointSolid, circleRect, drawMap } from "./maps";
import { updatePowerups, drawPowerups } from "./powerups";

export const W = 540;
export const H = 960;
const CX = W / 2;
const CY = H / 2 + 30;
const MAX_SPEED = 1500;
const MIN_SPEED = 220;

export const ARENAS = {
  circle: { label: "Cerchio", sides: 72, sub: 1 },
  hexagon: { label: "Esagono", sides: 6, sub: 12 },
  square: { label: "Quadrato", sides: 4, sub: 18 },
  triangle: { label: "Triangolo", sides: 3, sub: 24 },
};

let uid = 0;

export class Game {
  constructor(onEvent) {
    this.onEvent = onEvent || (() => {});
    this.settings = { arena: "circle", map: "fortezza", mode: "hp", gravity: 600, spin: 0.6, gap: 25, ballSize: 22, hp: 100, damage: 1, powerups: true };
    this.reset([]);
  }

  reset(entries, settings) {
    if (settings) this.settings = { ...this.settings, ...settings };
    this.map = MAPS[this.settings.map] || MAPS.fortezza;
    this.mapSegs = mapSegments(this.map);
    this.balls = [];
    this.particles = [];
    this.projectiles = [];
    this.powerups = [];
    this.powerTimer = 0;
    this.texts = [];
    this.rotation = 0;
    this.elapsed = 0;
    this.running = false;
    this.finished = false;
    this.winner = null;
    this.banner = null;
    this.started = 0;
    entries.forEach((e) => this.addBall(e.name, e.color, { weapon: e.weapon }));
  }

  get R() {
    return 225;
  }

  addBall(name, color, opts = {}) {
    const r = opts.r || this.settings.ballSize;
    let x = CX, y = CY;
    for (let t = 0; t < 40; t++) {
      if (this.settings.mode === "weapons") {
        const bd = this.map.bounds;
        x = bd.x + r + Math.random() * (bd.w - 2 * r);
        y = bd.y + r + 30 + Math.random() * 150;
        if (pointSolid(this.map, x, y)) continue;
      } else {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * (this.R * 0.6);
        x = CX + Math.cos(a) * d;
        y = CY + Math.sin(a) * d;
      }
      if (this.balls.every((b) => !b.alive || Math.hypot(b.x - x, b.y - y) > b.r + r + 2)) break;
    }
    const a = Math.random() * Math.PI * 2;
    const s = 300 + Math.random() * 250;
    const ball = {
      id: ++uid, name, color, x, y, r,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      hp: this.settings.hp, maxHp: this.settings.hp,
      alive: true, shieldUntil: 0, flash: 0, trail: [],
    };
    initWeapon(ball, opts.weapon);
    this.balls.push(ball);
    if (this.running) this.started = Math.max(this.started, this.aliveBalls().length);
    return ball;
  }

  aliveBalls() {
    return this.balls.filter((b) => b.alive);
  }

  findBall(name) {
    if (!name) return null;
    const n = name.toLowerCase();
    const alive = this.aliveBalls();
    return alive.find((b) => b.name.toLowerCase() === n) || alive.find((b) => b.name.toLowerCase().startsWith(n)) || null;
  }

  start() {
    if (this.finished || this.running) return;
    this.running = true;
    this.started = Math.max(this.started, this.aliveBalls().length);
  }

  pause() {
    this.running = false;
  }

  isSolidAt(x, y) {
    return pointSolid(this.map, x, y);
  }

  randomFreePoint(margin) {
    for (let t = 0; t < 30; t++) {
      let x, y;
      if (this.settings.mode === "weapons") {
        const bd = this.map.bounds;
        x = bd.x + margin + Math.random() * (bd.w - 2 * margin);
        y = bd.y + margin + Math.random() * (bd.h - 2 * margin - 60);
        if (this.map.zones.some((z) => circleRect({ x, y, r: margin + 4 }, z))) continue;
      } else {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * this.R * 0.65;
        x = CX + Math.cos(a) * d;
        y = CY + Math.sin(a) * d;
      }
      return [x, y];
    }
    return [CX, CY];
  }

  segments() {
    if (this.settings.mode === "weapons") return this.mapSegs;
    const { sides, sub } = ARENAS[this.settings.arena] || ARENAS.circle;
    const R = this.R;
    const verts = [];
    for (let k = 0; k < sides; k++) {
      const a = this.rotation + (Math.PI * 2 * k) / sides - Math.PI / 2;
      verts.push([CX + Math.cos(a) * R, CY + Math.sin(a) * R]);
    }
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const [x1, y1] = verts[k];
      const [x2, y2] = verts[(k + 1) % sides];
      for (let s = 0; s < sub; s++) {
        pts.push([x1 + ((x2 - x1) * s) / sub, y1 + ((y2 - y1) * s) / sub]);
      }
    }
    const total = pts.length;
    const gapCount = this.settings.mode === "escape" ? Math.max(1, Math.round((total * this.settings.gap) / 360)) : 0;
    const segs = [];
    for (let i = gapCount; i < total; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % total];
      segs.push([p[0], p[1], q[0], q[1]]);
    }
    return segs;
  }

  emit(type, data) {
    this.onEvent(type, data);
  }

  spark(x, y, color, n = 8, power = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * power;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.5, color });
    }
  }

  kill(b, reason) {
    if (!b.alive) return;
    b.alive = false;
    this.spark(b.x, b.y, b.color, 40, 420);
    this.texts.push({ x: b.x, y: b.y, text: reason === "escape" ? "FUORI!" : "K.O.", color: b.color, life: 1.4 });
    this.emit("death", { ball: b, reason });
  }

  damage(b, amount) {
    if (!b.alive || this.settings.mode === "escape") return;
    if (b.shieldUntil > this.elapsed) return;
    b.hp -= amount;
    b.flash = 0.15;
    if (b.hp <= 0) this.kill(b, "hp");
  }

  update(dt, speedMult = 1) {
    const total = dt * speedMult;
    const steps = Math.ceil(total / (1 / 240));
    const h = total / steps;
    for (let i = 0; i < steps; i++) this.step(h);
    this.updateFx(dt);
  }

  updateFx(dt) {
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    });
    this.particles = this.particles.filter((p) => p.life > 0);
    this.texts.forEach((t) => { t.y -= 40 * dt; t.life -= dt; });
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= 0) this.banner = null;
    }
  }

  step(dt) {
    if (!this.running) return;
    const st = this.settings;
    const weapons = st.mode === "weapons";
    this.elapsed += dt;
    this.rotation += st.spin * dt;
    const omega = st.spin;
    const segs = this.segments();
    const alive = this.aliveBalls();

    for (const b of alive) {
      b.vy += st.gravity * dt;
      if (b.magnetUntil > this.elapsed) {
        b.vx += (CX - b.x) * 6 * dt;
        b.vy += (CY - b.y) * 6 * dt;
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
      const minS = b.fastUntil > this.elapsed ? 650 : MIN_SPEED;
      if (sp < minS && sp > 0) { b.vx *= minS / sp; b.vy *= minS / sp; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.flash > 0) b.flash -= dt;
    }

    for (const b of alive) {
      for (const [x1, y1, x2, y2, zone] of segs) {
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        let t = ((b.x - x1) * dx + (b.y - y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const qx = x1 + dx * t, qy = y1 + dy * t;
        let nx = b.x - qx, ny = b.y - qy;
        const d = Math.hypot(nx, ny);
        if (d >= b.r || d === 0) continue;
        nx /= d; ny /= d;
        // make normal point toward center (inside)
        if (!weapons && nx * (CX - qx) + ny * (CY - qy) < 0 && Math.hypot(b.x - CX, b.y - CY) < this.R) { nx = -nx; ny = -ny; }
        b.x = qx + nx * b.r;
        b.y = qy + ny * b.r;
        const wx = -omega * (qy - CY), wy = omega * (qx - CX);
        const rx = b.vx - wx, ry = b.vy - wy;
        const vn = rx * nx + ry * ny;
        if (vn < 0) {
          b.vx = rx - 2 * vn * nx + wx;
          b.vy = ry - 2 * vn * ny + wy;
          if (-vn > 120) {
            this.emit("bounce", { speed: -vn, ball: b });
            this.spark(qx, qy, b.color, 3, 120);
          }
        }
        if (zone) HAZARDS[zone.type].contact?.(this, b);
      }
      const dc = Math.hypot(b.x - CX, b.y - CY);
      if (weapons) {
        this.map.zones.forEach((z) => HAZARDS[z.type].inside && circleRect(b, z) && HAZARDS[z.type].inside(this, b));
        const bd = this.map.bounds;
        b.x = Math.max(bd.x + b.r, Math.min(bd.x + bd.w - b.r, b.x));
        b.y = Math.max(bd.y + b.r, Math.min(bd.y + bd.h - b.r, b.y));
      } else if (st.mode === "escape") {
        if (dc > this.R + b.r + 6 || b.y > H + 50) this.kill(b, "escape");
      } else if (dc > this.R - b.r * 0.5) {
        const k = (this.R - b.r) / dc;
        b.x = CX + (b.x - CX) * k;
        b.y = CY + (b.y - CY) * k;
      }
    }

    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        if (!b.alive) continue;
        let nx = b.x - a.x, ny = b.y - a.y;
        const d = Math.hypot(nx, ny);
        const min = a.r + b.r;
        if (d >= min || d === 0) continue;
        nx /= d; ny /= d;
        const ma = a.r * a.r, mb = b.r * b.r;
        const overlap = min - d;
        a.x -= nx * overlap * (mb / (ma + mb));
        a.y -= ny * overlap * (mb / (ma + mb));
        b.x += nx * overlap * (ma / (ma + mb));
        b.y += ny * overlap * (ma / (ma + mb));
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn >= 0) continue;
        const jimp = (-2 * vn) / (1 / ma + 1 / mb);
        a.vx -= (jimp / ma) * nx; a.vy -= (jimp / ma) * ny;
        b.vx += (jimp / mb) * nx; b.vy += (jimp / mb) * ny;
        const impact = -vn;
        this.emit("collide", { speed: impact, a, b });
        this.spark((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffffff", 5, 200);
        if (st.mode === "hp") {
          const sa = Math.hypot(a.vx, a.vy), sb = Math.hypot(b.vx, b.vy);
          const base = (impact / 220) * st.damage * (0.6 + Math.random() * 0.8);
          const da = base * (sb / (sa + sb + 1)) * 2;
          const db = base * (sa / (sa + sb + 1)) * 2;
          this.damage(a, da);
          this.damage(b, db);
          if (da > 3) this.texts.push({ x: a.x, y: a.y - a.r, text: `-${Math.round(da)}`, color: "#fca5a5", life: 0.7 });
          if (db > 3) this.texts.push({ x: b.x, y: b.y - b.r, text: `-${Math.round(db)}`, color: "#fca5a5", life: 0.7 });
        }
      }
    }

    if (weapons) updateWeapons(this, dt);
    updatePowerups(this, dt);

    for (const b of this.aliveBalls()) {
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 10) b.trail.shift();
    }

    const left = this.aliveBalls();
    if (this.started >= 2 && left.length <= 1 && !this.finished) {
      this.finished = true;
      this.running = false;
      this.winner = left[0] || null;
      if (this.winner) this.spark(this.winner.x, this.winner.y, this.winner.color, 80, 600);
      this.emit("win", { ball: this.winner, time: this.elapsed });
    }
  }

  // ---------- Live command actions ----------
  boost(b) {
    const a = Math.random() * Math.PI * 2;
    b.vx += Math.cos(a) * 900;
    b.vy += Math.sin(a) * 900;
    this.spark(b.x, b.y, "#facc15", 20, 300);
  }

  shrink(b) {
    b.r = Math.max(8, b.r * 0.75);
  }

  grow(b) {
    b.r = Math.min(50, b.r * 1.25);
  }

  heal(b) {
    b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.4);
    this.texts.push({ x: b.x, y: b.y - b.r, text: "+HP", color: "#34d399", life: 1 });
  }

  shield(b) {
    b.shieldUntil = this.elapsed + 6;
  }

  magnet(b) {
    b.magnetUntil = this.elapsed + 3;
  }

  explode(x, y, power = 1400, radius = 260) {
    this.spark(x, y, "#f97316", 60, 600);
    for (const b of this.aliveBalls()) {
      const dx = b.x - x, dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const f = (1 - d / radius) * power;
      b.vx += (dx / d) * f;
      b.vy += (dy / d) * f;
      this.damage(b, (1 - d / radius) * 25);
    }
  }

  bomb() {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * this.R * 0.7;
    this.explode(CX + Math.cos(a) * d, CY + Math.sin(a) * d, 1200, 160);
  }

  nuke() {
    this.explode(CX, CY, 1600, 400);
  }

  say(text, color = "#ffffff") {
    this.banner = { text, color, life: 2.2 };
  }

  // ---------- Rendering ----------
  draw(ctx) {
    ctx.fillStyle = "#070a12";
    ctx.fillRect(0, 0, W, H);
    this.drawGrid(ctx);
    this.drawArena(ctx);
    this.drawBalls(ctx);
    this.drawFx(ctx);
    this.drawHud(ctx);
  }

  drawGrid(ctx) {
    ctx.strokeStyle = "rgba(139,92,246,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }

  drawArena(ctx) {
    if (this.settings.mode === "weapons") return drawMap(ctx, this);
    const hue = (this.elapsed * 40) % 360;
    const col = `hsl(${hue}, 90%, 62%)`;
    ctx.save();
    ctx.lineCap = "round";
    ctx.shadowColor = col;
    ctx.shadowBlur = 24;
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of this.segments()) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.stroke();
    ctx.restore();
  }

  drawBalls(ctx) {
    const hp = this.settings.mode !== "escape";
    const armed = this.settings.mode === "weapons";
    for (const b of this.aliveBalls()) {
      b.trail.forEach(([x, y], i) => {
        ctx.globalAlpha = (i / b.trail.length) * 0.25;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(x, y, b.r * (i / b.trail.length), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = b.flash > 0 ? "#ffffff" : b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, 1, b.x, b.y, b.r);
      g.addColorStop(0, "rgba(255,255,255,0.55)");
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(1, "rgba(0,0,0,0.25)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      if (armed) drawWeapon(ctx, b, this.elapsed);
      if (b.fastUntil > this.elapsed) {
        ctx.strokeStyle = "rgba(250,204,21,0.8)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (b.shieldUntil > this.elapsed) {
        ctx.strokeStyle = "rgba(103,232,249,0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${Math.max(10, Math.min(15, b.r * 0.6))}px Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      ctx.lineWidth = 3;
      const label = b.name.slice(0, 10);
      ctx.strokeText(label, b.x, b.y);
      ctx.fillText(label, b.x, b.y);
      if (hp) {
        const w = b.r * 2, y = b.y - b.r - 10;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(b.x - w / 2, y, w, 5);
        const pct = Math.max(0, b.hp / b.maxHp);
        ctx.fillStyle = pct > 0.5 ? "#10B981" : pct > 0.25 ? "#F59E0B" : "#EF4444";
        ctx.fillRect(b.x - w / 2, y, w * pct, 5);
      }
    }
  }

  drawFx(ctx) {
    drawProjectiles(ctx, this);
    drawPowerups(ctx, this);
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
      ctx.fillStyle = t.color;
      ctx.font = "800 18px Outfit, sans-serif";
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx) {
    const alive = this.aliveBalls().length;
    ctx.textAlign = "center";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 44px Outfit, sans-serif";
    ctx.shadowColor = "#8B5CF6";
    ctx.shadowBlur = 20;
    ctx.fillText(this.finished ? "ABBIAMO UN VINCITORE!" : "CHI VINCERÀ?", W / 2, 110);
    ctx.shadowBlur = 0;
    ctx.font = "600 22px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(`${alive} in gara  •  ${this.elapsed.toFixed(1)}s`, W / 2, 150);
    const DESC = { hp: "Ultima pallina in vita vince", escape: "Non uscire dal varco!", weapons: "Armi, lava e spuntoni: resiste solo una" };
    ctx.font = "500 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(DESC[this.settings.mode], W / 2, this.settings.mode === "weapons" ? H - 28 : H - 110);
    if (this.winner && this.finished) {
      ctx.font = "900 40px Outfit, sans-serif";
      ctx.fillStyle = this.winner.color;
      ctx.shadowColor = this.winner.color;
      ctx.shadowBlur = 24;
      ctx.fillText(this.winner.name.toUpperCase(), W / 2, H - 160);
      ctx.shadowBlur = 0;
    }
    if (this.banner) {
      ctx.globalAlpha = Math.min(1, this.banner.life);
      ctx.fillStyle = "rgba(11,15,25,0.85)";
      ctx.fillRect(30, 180, W - 60, 46);
      ctx.fillStyle = this.banner.color;
      ctx.font = "700 20px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(this.banner.text, W / 2, 210);
      ctx.globalAlpha = 1;
    }
  }
}
