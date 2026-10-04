import { Play, Pause, RotateCcw, Volume2, VolumeX, Circle, Square } from "lucide-react";

const SPEEDS = [1, 2, 4, 8];

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const PlaybackBar = ({ running, finished, onStart, onPause, onReset, speed, setSpeed, sound, setSound, stats, recording, recSeconds, onRecord }) => (
  <div className="glass playback" data-testid="playback-bar">
    <button className={`btn ${recording ? "btn-rec" : "btn-ghost"}`} onClick={onRecord} data-testid="record-button">
      {recording ? <><Square size={14} /> Stop <span className="mono" data-testid="record-timer">{fmt(recSeconds)}</span></> : <><Circle size={14} className="text-red-400" /> Registra</>}
    </button>
    {running ? (
      <button className="btn btn-ghost" onClick={onPause} data-testid="pause-button"><Pause size={18} /> Pausa</button>
    ) : (
      <button className="btn btn-primary" onClick={onStart} disabled={finished} data-testid="start-button">
        <Play size={18} /> {stats.elapsed > 0 ? "Riprendi" : "Libera le palline"}
      </button>
    )}
    <button className="btn btn-ghost" onClick={onReset} data-testid="reset-button"><RotateCcw size={18} /> Reset</button>
    <div className="speed-group" data-testid="speed-group">
      {SPEEDS.map((s) => (
        <button key={s} className={`chip ${speed === s ? "chip-on" : ""}`} onClick={() => setSpeed(s)} data-testid={`speed-${s}x`}>{s}x</button>
      ))}
    </div>
    <button className="btn btn-icon" onClick={() => setSound(!sound)} data-testid="sound-toggle" aria-label="suono">
      {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
    <div className="stats mono" data-testid="live-stats">
      <span data-testid="alive-count">{stats.alive}</span> vive · <span data-testid="elapsed-time">{stats.elapsed.toFixed(1)}s</span>
    </div>
  </div>
);
