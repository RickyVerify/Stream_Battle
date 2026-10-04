// Power-up registry. Add an entry with { label, symbol, color, modes, apply(game, ball) } to create new pickups.
export const POWERUP_RULES = { every: 5, max: 3, radius: 14 };

export const POWERUPS = {
  cuore: { label: "Cuore", symbol: "♥", color: "#F43F5E", modes: ["hp", "weapons"], apply: (game, b) => game.heal(b) },
  velocita: {
    label: "Velocità", symbol: "»", color: "#FACC15", modes: ["hp", "escape", "weapons"],
    apply: (game, b) => { b.fastUntil = game.elapsed + 5; game.boost(b); },
  },
  doppia: { label: "Arma doppia", symbol: "x2", color: "#A78BFA", modes: ["weapons"], apply: (game, b) => { b.doubleUntil = game.elapsed + 8; } },
  scudo: { label: "Scudo", symbol: "◎", color: "#67E8F9", modes: ["hp", "weapons"], apply: (game, b) => game.shield(b) },
};

const spawn = (game) => {
  const ids = Object.keys(POWERUPS).filter((id) => POWERUPS[id].modes.includes(game.settings.mode));
  if (!ids.length) return;
  const [x, y] = game.randomFreePoint(POWERUP_RULES.radius);
  game.powerups.push({ type: ids[Math.floor(Math.random() * ids.length)], x, y, age: 0 });
};

export const updatePowerups = (game, dt) => {
  if (!game.settings.powerups) return;
  game.powerTimer += dt;
  if (game.powerTimer >= POWERUP_RULES.every && game.powerups.length < POWERUP_RULES.max) {
    game.powerTimer = 0;
    spawn(game);
  }
  for (const p of game.powerups) {
    p.age += dt;
    const b = game.aliveBalls().find((o) => Math.hypot(o.x - p.x, o.y - p.y) < o.r + POWERUP_RULES.radius);
    if (!b) continue;
    const def = POWERUPS[p.type];
    def.apply(game, b);
    p.taken = true;
    game.texts.push({ x: p.x, y: p.y - 20, text: `${b.name}: ${def.label}!`, color: def.color, life: 1.2 });
    game.spark(p.x, p.y, def.color, 20, 280);
    game.emit("powerup", { ball: b, type: p.type });
  }
  game.powerups = game.powerups.filter((p) => !p.taken);
};

export const drawPowerups = (ctx, game) => {
  for (const p of game.powerups) {
    const def = POWERUPS[p.type];
    const r = POWERUP_RULES.radius * (1 + Math.sin(p.age * 5) * 0.1) * Math.min(1, p.age * 4);
    ctx.save();
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(11,15,25,0.85)";
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.font = "800 14px Outfit, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(def.symbol, p.x, p.y + 1);
    ctx.restore();
  }
};
