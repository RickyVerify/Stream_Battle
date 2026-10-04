import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Game, ARENAS } from "@/lib/engine";
import { initAudio, playBounce, playDeath, playWin, playPop, playHit, playParry, playShoot, setSound as setAudioSound } from "@/lib/audio";
import { runCommand, randomCommand } from "@/lib/commands";
import { liveEventToCommand } from "@/lib/liveRules";
import { useLiveSocket } from "@/lib/useLiveSocket";
import { MAPS } from "@/lib/maps";
import { startRecording, downloadBlob } from "@/lib/recorder";
import { ArenaCanvas } from "@/components/ArenaCanvas";
import { PlaybackBar } from "@/components/PlaybackBar";
import { BallList, randomEntries } from "@/components/BallList";
import { ArenaSettings } from "@/components/ArenaSettings";
import { LiveChat } from "@/components/LiveChat";
import { Connections } from "@/components/Connections";
import { Leaderboard } from "@/components/Leaderboard";
import { WinnerDialog } from "@/components/WinnerDialog";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
let logId = 0;

export default function ArenaPage() {
  const [entries, setEntries] = useState(() => randomEntries(8));
  const [settings, setSettings] = useState({ arena: "circle", map: "fortezza", mode: "hp", gravity: 600, spin: 0.6, gap: 25, ballSize: 22, hp: 100, damage: 1, powerups: true });
  const [speed, setSpeed] = useState(1);
  const [sound, setSound] = useState(true);
  const [bot, setBot] = useState(false);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ alive: 0, elapsed: 0, running: false, finished: false });
  const [winner, setWinner] = useState(null);
  const [board, setBoard] = useState([]);
  const [recSeconds, setRecSeconds] = useState(null);
  const recRef = useRef(null);
  const canvasRef = useRef(null);
  const speedRef = useRef(1);
  const handlerRef = useRef(() => {});
  const game = useMemo(() => new Game((t, d) => handlerRef.current(t, d)), []);

  const pushLog = useCallback((l) => setLogs((prev) => [...prev.slice(-80), { id: ++logId, ...l }]), []);

  const loadBoard = useCallback(() => {
    axios.get(`${API}/winners/leaderboard`).then((r) => setBoard(r.data)).catch(() => {});
  }, []);

  handlerRef.current = (type, d) => {
    if (type === "bounce" || type === "collide") playBounce(d.speed);
    if (type === "hit") playHit();
    if (type === "parry") playParry();
    if (type === "shoot") playShoot();
    if (type === "powerup") playPop();
    if (type === "death") {
      playDeath();
      pushLog({ text: `${d.ball.name} ${d.reason === "escape" ? "è uscita dall'arena" : "è stata eliminata"}` });
    }
    if (type === "win") {
      playWin();
      if (recRef.current) setTimeout(stopRecording, 2500);
      if (!d.ball) return;
      const w = { name: d.ball.name, color: d.ball.color, time: d.time, participants: game.started };
      setWinner(w);
      pushLog({ text: `${d.ball.name} VINCE!` });
      axios.post(`${API}/winners`, {
        name: w.name, color: w.color, mode: game.settings.mode, arena: game.settings.mode === "weapons" ? MAPS[game.settings.map].label : ARENAS[game.settings.arena].label,
        duration: +d.time.toFixed(2), participants: w.participants,
      }).then(loadBoard).catch(() => toast.error("Impossibile salvare il vincitore"));
    }
  };

  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { setAudioSound(sound); }, [sound]);
  useEffect(loadBoard, [loadBoard]);

  // Rebuild the arena whenever setup changes and the match has not started
  useEffect(() => {
    if (game.elapsed === 0) game.reset(entries, settings);
    else game.settings = { ...game.settings, gravity: settings.gravity, spin: settings.spin, gap: settings.gap, damage: settings.damage, powerups: settings.powerups };
  }, [entries, settings, game]);

  useEffect(() => {
    const t = setInterval(() => {
      setStats({ alive: game.aliveBalls().length, elapsed: game.elapsed, running: game.running, finished: game.finished });
      if (recRef.current) setRecSeconds((performance.now() - recRef.current.startedAt) / 1000);
    }, 200);
    return () => clearInterval(t);
  }, [game]);

  const handleCommand = useCallback((c) => {
    const res = runCommand(game, c.user, c.text);
    if (res.ok) playPop();
    if (res.spawned) setEntries((e) => [...e, res.spawned]);
    pushLog({ ...c, ok: res.ok, result: res.msg });
  }, [game, pushLog]);

  const wsOk = useLiveSocket((ev) => {
    const text = liveEventToCommand(game, ev);
    const user = ev.kind === "gift" ? `${ev.user} (${ev.text || "Super Chat"} ${ev.amount ?? ""} ${ev.currency || ""})`.trim() : ev.user;
    if (text) handleCommand({ user, platform: ev.platform, text });
    else pushLog({ user, platform: ev.platform, text: ev.text || "" });
  });

  useEffect(() => {
    if (!bot) return;
    let timer;
    const tick = () => {
      if (game.running) handleCommand(randomCommand(game, Math.random() < 0.5 ? "tiktok" : "youtube"));
      timer = setTimeout(tick, 1500 + Math.random() * 2500);
    };
    timer = setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [bot, game, handleCommand]);

  const stopRecording = async () => {
    const rec = recRef.current;
    if (!rec) return;
    recRef.current = null;
    setRecSeconds(null);
    const { blob, ext } = await rec.stop();
    downloadBlob(blob, ext);
    toast.success(`Video salvato (.${ext}) pronto per Shorts/TikTok`);
  };

  const toggleRecording = () => {
    if (recRef.current) return stopRecording();
    if (!window.MediaRecorder) return toast.error("Il browser non supporta la registrazione");
    initAudio();
    recRef.current = { ...startRecording(canvasRef.current), startedAt: performance.now() };
    setRecSeconds(0);
    toast("Registrazione avviata");
  };

  const start = () => {
    if (game.aliveBalls().length < 2) return toast.error("Servono almeno 2 palline");
    initAudio();
    game.start();
  };

  const reset = () => {
    game.reset(entries, settings);
    setWinner(null);
    setLogs([]);
  };

  const rematch = () => {
    reset();
    setTimeout(start, 50);
  };

  const locked = stats.elapsed > 0;

  return (
    <div className="page" data-testid="arena-page">
      <header className="topbar">
        <div>
          <h1 className="heading text-2xl lg:text-3xl font-black tracking-tight" data-testid="app-title">
            Palline <span className="grad">in Arena</span>
          </h1>
          <p className="muted text-xs">Simulatore fisico per Shorts & TikTok · vince solo l'ultima</p>
        </div>
        <span className={`live-pill ${stats.running ? "live-on" : ""}`} data-testid="live-indicator">● {stats.running ? "IN GARA" : stats.finished ? "FINITA" : "PRONTA"}</span>
      </header>

      <main className="grid-3">
        <aside className="glass panel" data-testid="setup-panel">
          <Tabs defaultValue="balls">
            <TabsList className="tabs-list">
              <TabsTrigger value="balls" data-testid="tab-balls">Palline</TabsTrigger>
              <TabsTrigger value="arena" data-testid="tab-arena">Arena</TabsTrigger>
            </TabsList>
            <TabsContent value="balls"><BallList entries={entries} setEntries={setEntries} locked={locked} mode={settings.mode} /></TabsContent>
            <TabsContent value="arena"><ArenaSettings settings={settings} update={(p) => setSettings((s) => ({ ...s, ...p }))} locked={locked} /></TabsContent>
          </Tabs>
        </aside>

        <section className="center-col">
          <ArenaCanvas game={game} speedRef={speedRef} canvasRef={canvasRef} />
          <PlaybackBar running={stats.running} finished={stats.finished} onStart={start} onPause={() => game.pause()} onReset={reset}
            speed={speed} setSpeed={setSpeed} sound={sound} setSound={setSound} stats={stats}
            recording={recSeconds !== null} recSeconds={recSeconds || 0} onRecord={toggleRecording} />
        </section>

        <aside className="glass panel" data-testid="live-panel">
          <Tabs defaultValue="chat" className="h-full flex flex-col">
            <TabsList className="tabs-list">
              <TabsTrigger value="chat" data-testid="tab-chat">Chat Live</TabsTrigger>
              <TabsTrigger value="connect" data-testid="tab-connect">Connessioni</TabsTrigger>
              <TabsTrigger value="board" data-testid="tab-board">Classifica</TabsTrigger>
            </TabsList>
            <TabsContent value="chat" className="flex-1"><LiveChat logs={logs} onCommand={handleCommand} bot={bot} setBot={setBot} /></TabsContent>
            <TabsContent value="connect"><Connections wsOk={wsOk} /></TabsContent>
            <TabsContent value="board"><Leaderboard rows={board} /></TabsContent>
          </Tabs>
        </aside>
      </main>

      <WinnerDialog winner={winner} onClose={() => setWinner(null)} onRematch={rematch} />
    </div>
  );
}
