import { Radio } from "lucide-react";
import { YouTubeConnect } from "@/components/YouTubeConnect";
import { LIVE_RULES } from "@/lib/liveRules";

export const Connections = ({ wsOk }) => (
  <div className="space-y-4" data-testid="connections-panel">
    <p className="muted text-xs leading-relaxed">
      I commenti che iniziano con <b className="mono">!</b> diventano comandi. Super Chat sotto {LIVE_RULES.bombThreshold}€ = boost a una pallina a caso,
      da {LIVE_RULES.bombThreshold}€ in su (o nuovi membri) = bomba nell'arena.
    </p>
    <YouTubeConnect wsOk={wsOk} />
    <div className="glass-inner space-y-2" data-testid="connection-tiktok">
      <div className="flex items-center justify-between">
        <span className="font-semibold flex items-center gap-2"><Radio size={16} /> TikTok Live</span>
        <span className="tag tag-sys">in arrivo</span>
      </div>
      <p className="muted text-[11px]">Non ancora attivo. La chat simulata resta disponibile.</p>
    </div>
  </div>
);
