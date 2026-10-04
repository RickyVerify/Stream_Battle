import { Trophy } from "lucide-react";

export const Leaderboard = ({ rows }) => (
  <div className="space-y-2" data-testid="leaderboard">
    {rows.map((r, i) => (
      <div key={r.name} className="lb-row" data-testid={`leaderboard-row-${i}`}>
        <span className={`rank ${i < 3 ? "rank-top" : ""}`}>{i + 1}</span>
        <span className="dot" style={{ background: r.color, boxShadow: `0 0 8px ${r.color}` }} />
        <span className="flex-1 truncate font-medium">{r.name}</span>
        <span className="mono text-xs muted">{r.best_time.toFixed(1)}s</span>
        <span className="mono text-sm text-amber-300 flex items-center gap-1"><Trophy size={13} />{r.wins}</span>
      </div>
    ))}
    {!rows.length && <p className="muted text-xs" data-testid="leaderboard-empty">Ancora nessun vincitore. Avvia una partita!</p>}
  </div>
);
