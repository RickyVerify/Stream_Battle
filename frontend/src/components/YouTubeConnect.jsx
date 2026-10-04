import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Youtube, KeyRound, Plug, Unplug, FlaskConical } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const errMsg = (e) => {
  const d = e.response?.data?.detail;
  return typeof d === "string" ? d : "Errore di connessione";
};

export const YouTubeConnect = ({ wsOk }) => {
  const [status, setStatus] = useState(null);
  const [key, setKey] = useState("");
  const [video, setVideo] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => axios.get(`${API}/live/youtube/status`).then((r) => setStatus(r.data)).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const call = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
    load();
  };

  const saveKey = () => call(async () => { await axios.put(`${API}/live/youtube/key`, { api_key: key }); setKey(""); }, "Chiave API salvata");
  const connect = () => call(() => axios.post(`${API}/live/youtube/connect`, { video }), "Collegato alla live YouTube");
  const disconnect = () => call(() => axios.post(`${API}/live/youtube/disconnect`), "Disconnesso");
  const test = (body) => call(() => axios.post(`${API}/live/test`, { platform: "youtube", user: "tester", ...body }), "Evento di prova inviato");

  return (
    <div className="glass-inner space-y-3" data-testid="connection-youtube">
      <div className="flex items-center justify-between">
        <span className="font-semibold flex items-center gap-2"><Youtube size={16} className="text-red-400" /> YouTube Live</span>
        <span className={`tag ${status?.connected ? "tag-yt" : "tag-sys"}`} data-testid="youtube-status">{status?.connected ? "collegato" : "offline"}</span>
      </div>

      <div className="space-y-1">
        <p className="label flex items-center gap-1"><KeyRound size={12} /> Chiave API Google</p>
        <p className="muted text-[11px]" data-testid="youtube-key-status">{status?.key_configured ? `Configurata: ${status.key_masked}` : "Non configurata"}</p>
        <div className="flex gap-2">
          <input type="password" className="field flex-1" placeholder="AIza..." value={key} onChange={(e) => setKey(e.target.value)} data-testid="youtube-key-input" />
          <button className="btn btn-ghost" disabled={busy || !key.trim()} onClick={saveKey} data-testid="youtube-key-save">Salva</button>
        </div>
      </div>

      <div className="space-y-1">
        <p className="label">Link o ID della live</p>
        <input className="field w-full" placeholder="https://youtube.com/live/..." value={video} onChange={(e) => setVideo(e.target.value)} data-testid="youtube-video-input" />
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" disabled={busy || !video.trim() || !status?.key_configured} onClick={connect} data-testid="youtube-connect-button"><Plug size={15} /> Collega</button>
          <button className="btn btn-ghost" disabled={busy || !status?.connected} onClick={disconnect} data-testid="youtube-disconnect-button"><Unplug size={15} /></button>
        </div>
        {status?.title && <p className="text-xs truncate" data-testid="youtube-title">{status.title}</p>}
        {status?.error && <p className="text-xs text-red-300" data-testid="youtube-error">{status.error}</p>}
        <p className="muted text-[11px]" data-testid="youtube-count">Messaggi ricevuti: {status?.messages ?? 0} · Canale eventi: {wsOk ? "attivo" : "riconnessione..."}</p>
      </div>

      <div className="space-y-1">
        <p className="label flex items-center gap-1"><FlaskConical size={12} /> Prova senza live</p>
        <div className="grid grid-cols-3 gap-2">
          <button className="chip chip-block" onClick={() => test({ kind: "comment", text: "!nuke" })} data-testid="youtube-test-comment">Commento</button>
          <button className="chip chip-block" onClick={() => test({ kind: "gift", text: "Super Chat", amount: 2 })} data-testid="youtube-test-small">Super Chat 2€</button>
          <button className="chip chip-block" onClick={() => test({ kind: "gift", text: "Super Chat", amount: 10 })} data-testid="youtube-test-big">Super Chat 10€</button>
        </div>
      </div>
    </div>
  );
};
