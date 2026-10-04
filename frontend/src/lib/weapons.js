// Weapon registry. To add a new weapon, add an entry built with melee() or ranged().
const TAU = Math.PI * 2;

const melee = (cfg) => ({ kind: "melee", ...cfg });
const ranged = (cfg) => ({ kind: "ranged", ...cfg });

export const WEAPONS = {
  spada: melee({ label: "Spada", length: 1.6, spin: 5, damage: 5, knock: 500, width: 5, color: "#E2E8F0", grow: 0.08, maxLength: 3 }),
  lancia: melee({ label: "Lancia", length: 2.4, spin: 3, damage: 7, knock: 650, width: 3, color: "#FBBF24" }),
  martello: melee({ label: "Martello", length: 1.3, spin: 2.6, damage: 10, knock: 1000, width: 4, color: "#B45309", head: true }),
  falce: melee({ label: "Falce", length: 1.8, spin: 7, damage: 3, knock: 350, width: 3, color: "#C084FC", curve: true }),
  pistola: ranged({ label: "Pistola", cooldown: 0.9, speed: 850, damage: 4, gravity: 0, color: "#FDE047" }),
  arco: ranged({ label: "Arco", cooldown: 1.5, speed: 700, damage: 7, gravity: 420, color: "#86EFAC" }),
};

export const WEAPON_IDS = Object.keys(WEAPONS);
export const randomWeapon = () => WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)];

export const initWeapon = (b, id) => {
  b.weapon = WEAPONS[id] ? id : randomWeapon();
  const w = WEAPONS[b.weapon];
  b.wAngle = Math.random() * TAU;
  b.wDir = Math.random() < 0.5 ? 1 : -1;
  b.wLen = w.length || 0;
  b.wCd = Math.random() * (w.cooldown || 1);
  b.hitCd = {};
  b.parryCd = 0;
};

const bladeSeg = (b, off = 0) => {
  const c = Math.cos(b.wAngle + off), s = Math.sin(b.wAngle + off);
  return [b.x + c * b.r * 0.8, b.y + s * b.r * 0.8, b.x + c * b.r * (1 + b.wLen), b.y + s * b.r * (1 + b.wLen)];
};

const isDouble = (b, t) => b.doubleUntil > t;

const segDist = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
};

const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const segIntersect = ([a1, a2, a3, a4], [b1, b2, b3, b4]) =>
  cross(a1, a2, a3, a4, b1, b2) * cross(a1, a2, a3, a4, b3, b4) < 0 && cross(b1, b2, b3, b4, a1, a2) * cross(b1, b2, b3, b4, a3, a4) < 0;

const nearestEnemy = (game, b) => {
  let best = null, bd = Infinity;
  for (const o of game.aliveBalls()) {
    if (o === b) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
};

export const hit = (game, from, to, dmg, knock) => {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
  to.vx += (dx / d) * knock;
  to.vy += (dy / d) * knock;
  game.damage(to, dmg);
  game.texts.push({ x: to.x, y: to.y - to.r, text: `-${Math.round(dmg)}`, color: "#FCA5A5", life: 0.7 });
  game.spark(to.x, to.y, to.color, 8, 260);
  game.emit("hit", { damage: dmg });
};

const fire = (game, b, tgt, w) => {
  const shots = isDouble(b, game.elapsed) ? [-0.15, 0.15] : [0];
  for (const spread of shots) {
    const a = Math.atan2(tgt.y - b.y, tgt.x - b.x) + spread;
    const d = Math.hypot(tgt.x - b.x, tgt.y - b.y) || 1;
    const vx = Math.cos(a) * w.speed;
    let vy = Math.sin(a) * w.speed;
    if (w.gravity) vy -= (w.gravity * (d / w.speed)) / 2;
    game.projectiles.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx, vy, g: w.gravity, owner: b.id, damage: w.damage * game.settings.damage, color: w.color, life: 3 });
  }
  game.emit("shoot", {});
};

const updateProjectiles = (game, dt) => {
  for (const p of game.projectiles) {
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (game.isSolidAt(p.x, p.y)) { p.life = 0; game.spark(p.x, p.y, p.color, 3, 100); continue; }
    for (const o of game.aliveBalls()) {
      if (o.id === p.owner || Math.hypot(o.x - p.x, o.y - p.y) > o.r) continue;
      hit(game, { x: p.x - p.vx, y: p.y - p.vy }, o, p.damage, 220);
      p.life = 0;
      break;
    }
  }
  game.projectiles = game.projectiles.filter((p) => p.life > 0);
};

export const updateWeapons = (game, dt) => {
  const balls = game.aliveBalls();
  const t = game.elapsed;
  for (const b of balls) {
    const w = WEAPONS[b.weapon];
    if (b.parryCd > 0) b.parryCd -= dt;
    if (w.kind === "melee") { b.wAngle += w.spin * b.wDir * dt; continue; }
    b.wCd -= dt;
    const tgt = nearestEnemy(game, b);
    if (!tgt) continue;
    b.wAngle = Math.atan2(tgt.y - b.y, tgt.x - b.x);
    if (b.wCd <= 0) { b.wCd = w.cooldown; fire(game, b, tgt, w); }
  }
  for (const a of balls) {
    const wa = WEAPONS[a.weapon];
    if (wa.kind !== "melee" || !a.alive) continue;
    const sa = bladeSeg(a);
    const blades = isDouble(a, t) ? [sa, bladeSeg(a, Math.PI)] : [sa];
    for (const o of balls) {
      if (o === a || !o.alive) continue;
      const so = WEAPONS[o.weapon].kind === "melee" ? bladeSeg(o) : null;
      if (so && a.id < o.id && a.parryCd <= 0 && o.parryCd <= 0 && segIntersect(sa, so)) {
        a.wDir *= -1; o.wDir *= -1;
        a.parryCd = o.parryCd = 0.25;
        game.spark((sa[2] + so[2]) / 2, (sa[3] + so[3]) / 2, "#FFFFFF", 12, 300);
        game.emit("parry", {});
        continue;
      }
      if (blades.some((s) => segDist(o.x, o.y, ...s) < o.r) && (a.hitCd[o.id] || 0) <= t) {
        a.hitCd[o.id] = t + 0.45;
        hit(game, a, o, wa.damage * game.settings.damage, wa.knock);
        if (wa.grow) a.wLen = Math.min(wa.maxLength, a.wLen + wa.grow);
      }
    }
  }
  updateProjectiles(game, dt);
};

const drawBlade = (ctx, b, w, off) => {
  const [x1, y1, x2, y2] = bladeSeg(b, off);
  ctx.save();
  ctx.lineWidth = w.width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  if (w.head) {
    ctx.translate(x2, y2); ctx.rotate(b.wAngle + off);
    ctx.fillRect(-6, -b.r * 0.5, 12, b.r);
  } else if (w.curve) {
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x2, y2, b.r * 0.6, b.wAngle + off + Math.PI / 2, b.wAngle + off + Math.PI * 1.3); ctx.stroke();
  }
  ctx.restore();
};

export const drawWeapon = (ctx, b, t) => {
  const w = WEAPONS[b.weapon];
  if (!w) return;
  ctx.save();
  ctx.strokeStyle = w.color;
  ctx.fillStyle = w.color;
  ctx.shadowColor = w.color;
  ctx.shadowBlur = 10;
  ctx.lineCap = "round";
  if (w.kind === "melee") {
    drawBlade(ctx, b, w, 0);
    if (isDouble(b, t)) drawBlade(ctx, b, w, Math.PI);
  } else {
    ctx.translate(b.x, b.y); ctx.rotate(b.wAngle);
    if (b.weapon === "arco") {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(b.r * 0.9, 0, b.r * 0.7, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    } else {
      ctx.fillStyle = "#334155";
      ctx.fillRect(b.r * 0.6, -4, b.r * 0.9, 8);
    }
  }
  ctx.restore();
};

export const drawProjectiles = (ctx, game) => {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const p of game.projectiles) {
    const s = Math.hypot(p.vx, p.vy) || 1;
    ctx.strokeStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.vx / s) * 14, p.y - (p.vy / s) * 14); ctx.stroke();
  }
  ctx.restore();
};
