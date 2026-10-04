// Weapon-mode maps and hazards. Add a hazard to HAZARDS and use its type in a map's zones.
const BOUNDS = { x: 12, y: 180, w: 516, h: 720 };

export const circleRect = (b, z) => {
  const cx = Math.max(z.x, Math.min(b.x, z.x + z.w));
  const cy = Math.max(z.y, Math.min(b.y, z.y + z.h));
  return Math.hypot(b.x - cx, b.y - cy) < b.r;
};

export const HAZARDS = {
  platform: {
    solid: true,
    draw(ctx, z) {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.shadowColor = "#8B5CF6";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#8B5CF6";
      ctx.fillRect(z.x, z.y, z.w, 3);
    },
  },
  spikes: {
    solid: true,
    contact(game, b) {
      if ((b.spikeCd || 0) > game.elapsed) return;
      b.spikeCd = game.elapsed + 0.5;
      const dmg = 10 * game.settings.damage;
      game.damage(b, dmg);
      game.texts.push({ x: b.x + (Math.random() - 0.5) * 40, y: b.y - b.r - Math.random() * 20, text: `-${Math.round(dmg)} SPUNTONI`, color: "#E2E8F0", life: 0.9 });
      game.spark(b.x, b.y, "#E2E8F0", 10, 260);
      game.emit("hit", { damage: dmg });
    },
    draw(ctx, z) {
      const n = Math.max(2, Math.round(z.w / 16));
      const sw = z.w / n;
      ctx.fillStyle = "#CBD5E1";
      ctx.shadowColor = "#F8FAFC";
      ctx.shadowBlur = 6;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = z.x + i * sw;
        if (z.down) { ctx.moveTo(x, z.y); ctx.lineTo(x + sw / 2, z.y + z.h); ctx.lineTo(x + sw, z.y); }
        else { ctx.moveTo(x, z.y + z.h); ctx.lineTo(x + sw / 2, z.y); ctx.lineTo(x + sw, z.y + z.h); }
      }
      ctx.fill();
    },
  },
  lava: {
    solid: false,
    inside(game, b) {
      if ((b.lavaCd || 0) > game.elapsed) return;
      b.lavaCd = game.elapsed + 0.4;
      const dmg = 15 * game.settings.damage;
      game.damage(b, dmg);
      b.vy = -Math.max(750, Math.abs(b.vy));
      game.texts.push({ x: b.x + (Math.random() - 0.5) * 40, y: b.y - b.r - Math.random() * 20, text: `-${Math.round(dmg)} LAVA`, color: "#FB923C", life: 0.9 });
      game.spark(b.x, b.y, "#F97316", 16, 320);
      game.emit("hit", { damage: dmg });
    },
    draw(ctx, z, t) {
      const g = ctx.createLinearGradient(0, z.y, 0, z.y + z.h);
      g.addColorStop(0, "#FDBA74");
      g.addColorStop(0.4, "#F97316");
      g.addColorStop(1, "#7C2D12");
      ctx.fillStyle = g;
      ctx.shadowColor = "#F97316";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(z.x, z.y + z.h);
      for (let x = 0; x <= z.w; x += 8) ctx.lineTo(z.x + x, z.y + Math.sin(x / 14 + t * 3) * 3 + 3);
      ctx.lineTo(z.x + z.w, z.y + z.h);
      ctx.fill();
    },
  },
};

export const MAPS = {
  fortezza: {
    label: "Fortezza",
    bounds: BOUNDS,
    zones: [
      { type: "platform", x: 60, y: 400, w: 150, h: 16 },
      { type: "platform", x: 330, y: 400, w: 150, h: 16 },
      { type: "platform", x: 190, y: 570, w: 160, h: 16 },
      { type: "spikes", x: 230, y: 554, w: 80, h: 16 },
      { type: "platform", x: 40, y: 730, w: 120, h: 16 },
      { type: "platform", x: 380, y: 730, w: 120, h: 16 },
      { type: "lava", x: 190, y: 868, w: 160, h: 32 },
      { type: "spikes", x: 12, y: 876, w: 112, h: 24 },
      { type: "spikes", x: 416, y: 876, w: 112, h: 24 },
    ],
  },
  vulcano: {
    label: "Vulcano",
    bounds: BOUNDS,
    zones: [
      { type: "spikes", x: 160, y: 180, w: 220, h: 22, down: true },
      { type: "platform", x: 40, y: 360, w: 130, h: 16 },
      { type: "platform", x: 370, y: 360, w: 130, h: 16 },
      { type: "platform", x: 205, y: 500, w: 130, h: 16 },
      { type: "platform", x: 60, y: 650, w: 110, h: 16 },
      { type: "platform", x: 370, y: 650, w: 110, h: 16 },
      { type: "lava", x: 12, y: 856, w: 516, h: 44 },
    ],
  },
};

export const mapSegments = (map) => {
  const segs = [];
  const rect = ({ x, y, w, h }, zone) =>
    segs.push([x, y, x + w, y, zone], [x + w, y, x + w, y + h, zone], [x + w, y + h, x, y + h, zone], [x, y + h, x, y, zone]);
  rect(map.bounds, null);
  map.zones.forEach((z) => HAZARDS[z.type].solid && rect(z, z));
  return segs;
};

export const pointSolid = (map, x, y) => {
  const b = map.bounds;
  if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return true;
  return map.zones.some((z) => HAZARDS[z.type].solid && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
};

export const drawMap = (ctx, game) => {
  const { bounds: b, zones } = game.map;
  const hue = (game.elapsed * 40) % 360;
  ctx.save();
  ctx.strokeStyle = `hsl(${hue}, 90%, 62%)`;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 20;
  ctx.lineWidth = 5;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  zones.forEach((z) => {
    ctx.save();
    HAZARDS[z.type].draw(ctx, z, game.elapsed);
    ctx.restore();
  });
  ctx.restore();
};
