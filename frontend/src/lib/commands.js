import { WEAPONS, WEAPON_IDS, initWeapon } from "./weapons";

export const COLORS = {
  rosso: "#EF4444", blu: "#3B82F6", verde: "#22C55E", giallo: "#FACC15", viola: "#A855F7",
  rosa: "#EC4899", arancione: "#F97316", ciano: "#06B6D4", bianco: "#F8FAFC", lime: "#84CC16",
  oro: "#F59E0B", azzurro: "#38BDF8", marrone: "#A16207", grigio: "#94A3B8",
};

export const PALETTE = Object.values(COLORS);

export const randomColor = () => PALETTE[Math.floor(Math.random() * PALETTE.length)];

export const COMMAND_HELP = [
  { cmd: "!spawn <nome> <colore> <arma>", desc: "Aggiunge una pallina (arma opzionale)" },
  { cmd: "!boost <nome>", desc: "Spinta ad alta velocità" },
  { cmd: "!shrink <nome>", desc: "Rimpicciolisce la pallina" },
  { cmd: "!grow <nome>", desc: "Ingrandisce la pallina" },
  { cmd: "!heal <nome>", desc: "Ripristina HP (modalità HP)" },
  { cmd: "!gift bomba|calamita|scudo [nome]", desc: "Regalo speciale" },
  { cmd: "!nuke", desc: "Esplosione centrale" },
  { cmd: "!arma <nome> <arma>", desc: "Cambia arma (modalità Armi)" },
];

const resolveColor = (c) => {
  if (!c) return randomColor();
  const k = c.toLowerCase();
  if (COLORS[k]) return COLORS[k];
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  return randomColor();
};

// Extensible command registry: add "!nome": (game, user, args) => ({ ok, msg }) to create new chat commands.
export const EXTRA_COMMANDS = {
  "!arma": (game, user, args) => {
    const b = game.findBall(args[0]);
    if (!b) return { ok: false, msg: `pallina "${args[0] || "?"}" non trovata` };
    const id = (args[1] || "").toLowerCase();
    if (!WEAPONS[id]) return { ok: false, msg: `arma sconosciuta (${WEAPON_IDS.join(", ")})` };
    initWeapon(b, id);
    game.say(`${user}: ${b.name} impugna ${WEAPONS[id].label}`, b.color);
    return { ok: true, msg: `${b.name} → ${WEAPONS[id].label}` };
  },
};

// Executes a chat command against the game. Returns {ok, msg}.
export const runCommand = (game, user, text) => {
  const parts = text.trim().split(/\s+/);
  const cmd = (parts[0] || "").toLowerCase();
  const arg = parts[1];
  const target = () => game.findBall(arg);
  const need = (fn, label) => {
    const b = target();
    if (!b) return { ok: false, msg: `pallina "${arg || "?"}" non trovata` };
    fn(b);
    game.say(`${user}: ${label} ${b.name}`, b.color);
    return { ok: true, msg: `${label} ${b.name}` };
  };

  switch (cmd) {
    case "!spawn": {
      if (game.finished) return { ok: false, msg: "partita finita" };
      const name = (arg || user).slice(0, 14);
      const extra = parts.slice(2);
      const weapon = extra.map((p) => p.toLowerCase()).find((p) => WEAPONS[p]);
      const color = extra.find((p) => !WEAPONS[p.toLowerCase()]);
      const b = game.addBall(name, resolveColor(color), { weapon });
      const armed = game.settings.mode === "weapons" ? ` con ${WEAPONS[b.weapon].label}` : "";
      game.say(`${user} ha aggiunto ${b.name}${armed}!`, b.color);
      return { ok: true, msg: `nuova pallina ${b.name}${armed}`, spawned: { name: b.name, color: b.color, weapon: b.weapon } };
    }
    case "!boost":
      return need((b) => game.boost(b), "BOOST a");
    case "!shrink":
      return need((b) => game.shrink(b), "rimpicciolisce");
    case "!grow":
      return need((b) => game.grow(b), "ingrandisce");
    case "!heal":
      return need((b) => game.heal(b), "cura");
    case "!nuke":
      game.nuke();
      game.say(`${user} ha lanciato una NUKE!`, "#F97316");
      return { ok: true, msg: "NUKE!" };
    case "!gift": {
      const type = (arg || "").toLowerCase();
      const pick = game.findBall(parts[2]) || game.aliveBalls()[Math.floor(Math.random() * game.aliveBalls().length)];
      if (type === "bomba") {
        game.bomb();
        game.say(`${user} regala una BOMBA!`, "#F97316");
        return { ok: true, msg: "regalo: bomba" };
      }
      if (!pick) return { ok: false, msg: "nessuna pallina in gara" };
      if (type === "calamita") {
        game.magnet(pick);
        game.say(`${user}: CALAMITA su ${pick.name}`, pick.color);
        return { ok: true, msg: `calamita su ${pick.name}` };
      }
      if (type === "scudo") {
        game.shield(pick);
        game.say(`${user}: SCUDO a ${pick.name}`, "#67E8F9");
        return { ok: true, msg: `scudo a ${pick.name}` };
      }
      return { ok: false, msg: "regalo sconosciuto (bomba, calamita, scudo)" };
    }
    default: {
      const fn = EXTRA_COMMANDS[cmd];
      return fn ? fn(game, user, parts.slice(1)) : { ok: false, msg: "comando sconosciuto" };
    }
  }
};

const VIEWERS = ["luca_99", "giuly.x", "MarcoGamer", "sofi_tok", "pixel_ale", "frank88", "chiara.live", "davide_yt", "nonna_pina", "zeta_zero"];
const GIFT_TYPES = ["bomba", "calamita", "scudo"];

export const randomViewer = () => VIEWERS[Math.floor(Math.random() * VIEWERS.length)];

export const randomCommand = (game, platform) => {
  const alive = game.aliveBalls();
  const name = alive.length ? alive[Math.floor(Math.random() * alive.length)].name : "x";
  const colorNames = Object.keys(COLORS);
  const opts = [
    `!boost ${name}`, `!boost ${name}`, `!shrink ${name}`, `!grow ${name}`, `!heal ${name}`,
    `!spawn ${randomViewer().split(/[._]/)[0]} ${colorNames[Math.floor(Math.random() * colorNames.length)]} ${WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)]}`,
    `!gift ${GIFT_TYPES[Math.floor(Math.random() * 3)]} ${name}`,
  ];
  if (Math.random() < 0.05) opts.push("!nuke");
  if (game.settings.mode === "weapons") opts.push(`!arma ${name} ${WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)]}`);
  return { user: randomViewer(), platform, text: opts[Math.floor(Math.random() * opts.length)] };
};
