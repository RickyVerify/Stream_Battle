// Maps live-stream events (comments, Super Chat, memberships) to game commands.
export const LIVE_RULES = {
  bombThreshold: 5, // Super Chat >= this amount => bomb, otherwise boost a random ball
};

export const liveEventToCommand = (game, ev) => {
  if (ev.kind === "comment") {
    const t = (ev.text || "").trim();
    return t.startsWith("!") ? t : null;
  }
  if (ev.kind === "gift") {
    if ((ev.amount || 0) >= LIVE_RULES.bombThreshold) return "!gift bomba";
    const alive = game.aliveBalls();
    if (!alive.length) return null;
    return `!boost ${alive[Math.floor(Math.random() * alive.length)].name}`;
  }
  return null;
};
