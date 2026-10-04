import { useEffect, useRef, useState } from "react";
import { Send, Bot } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { COMMAND_HELP } from "@/lib/commands";

const PLATFORM_STYLE = { tiktok: "tag-tiktok", youtube: "tag-yt", manuale: "tag-man" };

export const LiveChat = ({ logs, onCommand, bot, setBot }) => {
  const [text, setText] = useState("");
  const [user, setUser] = useState("regia");
  const [platform, setPlatform] = useState("tiktok");
  const feed = useRef(null);

  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [logs]);

  const send = () => {
    if (!text.trim()) return;
    onCommand({ user: user || "anonimo", platform, text });
    setText("");
  };

  return (
    <div className="flex flex-col gap-3 h-full" data-testid="live-chat">
      <div className="flex items-center justify-between glass-inner">
        <span className="flex items-center gap-2 text-sm"><Bot size={16} /> Spettatori simulati</span>
        <Switch checked={bot} onCheckedChange={setBot} data-testid="bot-toggle" />
      </div>
      <div className="feed" ref={feed} data-testid="chat-feed">
        {logs.map((l) => (
          <div key={l.id} className={`msg ${l.ok === false ? "msg-err" : ""}`} data-testid="chat-message">
            <span className={`tag ${PLATFORM_STYLE[l.platform] || "tag-sys"}`}>{l.platform || "sistema"}</span>
            {l.user && <b className="mr-1">{l.user}</b>}
            <span className="mono text-[12px]">{l.text}</span>
            {l.result && <span className="muted block text-[11px]">→ {l.result}</span>}
          </div>
        ))}
        {!logs.length && <p className="muted text-xs">I commenti della live appariranno qui.</p>}
      </div>
      <div className="flex gap-2">
        <select className="field w-28" value={platform} onChange={(e) => setPlatform(e.target.value)} data-testid="platform-select">
          <option value="tiktok">TikTok</option>
          <option value="youtube">YouTube</option>
          <option value="manuale">Manuale</option>
        </select>
        <input className="field flex-1" value={user} onChange={(e) => setUser(e.target.value)} placeholder="utente" data-testid="chat-user-input" />
      </div>
      <div className="flex gap-2">
        <input className="field flex-1 mono" value={text} placeholder="!boost Rosso" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()} data-testid="chat-command-input" />
        <button className="btn btn-primary btn-sq" onClick={send} data-testid="chat-send-button" aria-label="invia"><Send size={16} /></button>
      </div>
      <div className="help" data-testid="command-help">
        {COMMAND_HELP.map((c) => (
          <button key={c.cmd} className="help-row" onClick={() => setText(c.cmd.split(" ")[0] + " ")} data-testid={`help-${c.cmd.split(" ")[0].slice(1)}`}>
            <span className="mono text-violet-300">{c.cmd}</span>
            <span className="muted">{c.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
