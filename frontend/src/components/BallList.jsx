import { useState } from "react";
import { Plus, Shuffle, X } from "lucide-react";
import { PALETTE, randomColor } from "@/lib/commands";
import { WEAPONS, randomWeapon } from "@/lib/weapons";

const NAMES = ["Rosso", "Blu", "Verde", "Giallo", "Viola", "Rosa", "Arancio", "Ciano", "Lime", "Oro", "Neve", "Fulmine", "Razzo", "Ninja", "Pepe", "Lampo", "Bolla", "Cometa", "Zorro", "Tigre"];

export const randomEntries = (n) =>
  Array.from({ length: n }, (_, i) => ({ name: NAMES[i % NAMES.length] + (i >= NAMES.length ? i : ""), color: PALETTE[i % PALETTE.length], weapon: randomWeapon() }));

const WeaponSelect = ({ value, onChange, testId, allowRandom }) => (
  <select className="field field-sm" value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId}>
    {allowRandom && <option value="casuale">Casuale</option>}
    {Object.entries(WEAPONS).map(([id, w]) => <option key={id} value={id}>{w.label}</option>)}
  </select>
);

export const BallList = ({ entries, setEntries, locked, mode }) => {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PALETTE[0]);
  const [weapon, setWeapon] = useState("casuale");
  const [count, setCount] = useState(8);
  const armed = mode === "weapons";

  const add = () => {
    if (!name.trim()) return;
    setEntries([...entries, { name: name.trim().slice(0, 14), color, weapon: weapon === "casuale" ? randomWeapon() : weapon }]);
    setName("");
    setColor(randomColor());
  };

  const setRowWeapon = (i, w) => setEntries(entries.map((e, j) => (j === i ? { ...e, weapon: w } : e)));

  return (
    <div className="space-y-4" data-testid="ball-list-section">
      <div className="flex gap-2">
        <input className="field flex-1" placeholder="Nome pallina" value={name} disabled={locked}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} data-testid="ball-name-input" />
        <input type="color" className="color-field" value={color} disabled={locked} onChange={(e) => setColor(e.target.value)} data-testid="ball-color-input" />
        <button className="btn btn-primary btn-sq" onClick={add} disabled={locked} data-testid="add-ball-button" aria-label="aggiungi"><Plus size={18} /></button>
      </div>
      {armed && !locked && (
        <div className="flex items-center gap-2 text-xs">
          <span className="muted">Arma nuova pallina</span>
          <WeaponSelect value={weapon} onChange={setWeapon} testId="new-ball-weapon-select" allowRandom />
        </div>
      )}
      <div className="flex gap-2 items-center">
        <input type="number" min={2} max={60} className="field w-20" value={count} disabled={locked}
          onChange={(e) => setCount(Math.max(2, Math.min(60, +e.target.value || 2)))} data-testid="random-count-input" />
        <button className="btn btn-ghost flex-1" disabled={locked} onClick={() => setEntries(randomEntries(count))} data-testid="random-balls-button">
          <Shuffle size={16} /> Genera casuali
        </button>
      </div>
      <div className="ball-list" data-testid="ball-list">
        {entries.map((e, i) => (
          <div key={i} className="ball-row" data-testid={`ball-row-${i}`}>
            <span className="dot" style={{ background: e.color, boxShadow: `0 0 10px ${e.color}` }} />
            <span className="flex-1 truncate">{e.name}</span>
            {armed && (locked
              ? <span className="muted text-xs" data-testid={`ball-weapon-${i}`}>{WEAPONS[e.weapon]?.label}</span>
              : <WeaponSelect value={e.weapon} onChange={(w) => setRowWeapon(i, w)} testId={`ball-weapon-select-${i}`} />)}
            {!locked && (
              <button className="icon-x" onClick={() => setEntries(entries.filter((_, j) => j !== i))} data-testid={`remove-ball-${i}`} aria-label="rimuovi"><X size={14} /></button>
            )}
          </div>
        ))}
        {!entries.length && <p className="muted text-xs">Nessuna pallina. Aggiungine almeno 2.</p>}
      </div>
      {locked && <p className="muted text-xs" data-testid="locked-hint">Partita in corso: premi Reset per modificare le palline (o usa !spawn dalla chat).</p>}
    </div>
  );
};
