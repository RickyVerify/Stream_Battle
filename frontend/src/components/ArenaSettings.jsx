import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ARENAS } from "@/lib/engine";
import { MAPS } from "@/lib/maps";
import { Swords, DoorOpen, Flame } from "lucide-react";

const MODES = [
  { id: "hp", label: "Combattimento HP", desc: "Si scontrano e perdono vita", icon: Swords },
  { id: "escape", label: "Fuga dal varco", desc: "Chi esce è eliminato", icon: DoorOpen },
  { id: "weapons", label: "Armi", desc: "Spade, pistole, lava e spuntoni", icon: Flame },
];

const Range = ({ label, value, min, max, step, onChange, id, suffix = "" }) => (
  <div className="space-y-2">
    <div className="flex justify-between text-xs"><span className="muted">{label}</span><span className="mono" data-testid={`${id}-value`}>{value}{suffix}</span></div>
    <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} data-testid={`${id}-slider`} />
  </div>
);

export const ArenaSettings = ({ settings, update, locked }) => (
  <div className="space-y-5" data-testid="arena-settings">
    <div>
      <p className="label">Modalità</p>
      <div className="grid grid-cols-2 gap-2">
        {MODES.map(({ id, label, desc, icon: Icon }) => (
          <button key={id} disabled={locked} className={`opt ${settings.mode === id ? "opt-on" : ""}`} onClick={() => update({ mode: id })} data-testid={`mode-${id}`}>
            <Icon size={18} />
            <span className="font-semibold text-sm">{label}</span>
            <span className="muted text-[11px] leading-tight">{desc}</span>
          </button>
        ))}
      </div>
    </div>
    {settings.mode === "weapons" ? (
      <div>
        <p className="label">Mappa (arena grande)</p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(MAPS).map(([id, m]) => (
            <button key={id} disabled={locked} className={`chip chip-block ${settings.map === id ? "chip-on" : ""}`} onClick={() => update({ map: id })} data-testid={`map-${id}`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
    ) : (
      <div>
        <p className="label">Arena</p>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(ARENAS).map(([id, a]) => (
            <button key={id} disabled={locked} className={`chip chip-block ${settings.arena === id ? "chip-on" : ""}`} onClick={() => update({ arena: id })} data-testid={`arena-${id}`}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    )}
    <Range id="gravity" label="Gravità" value={settings.gravity} min={0} max={1500} step={50} onChange={(v) => update({ gravity: v })} />
    <div className="flex items-center justify-between glass-inner">
      <span className="text-sm">Potenziamenti <span className="muted text-[11px] block">Cuori, velocità, arma doppia, scudo</span></span>
      <Switch checked={settings.powerups} onCheckedChange={(v) => update({ powerups: v })} data-testid="powerups-toggle" />
    </div>
    {settings.mode !== "weapons" && (
      <Range id="spin" label="Rotazione arena" value={settings.spin} min={-3} max={3} step={0.1} onChange={(v) => update({ spin: +v.toFixed(1) })} suffix=" rad/s" />
    )}
    {settings.mode === "escape" && (
      <Range id="gap" label="Ampiezza varco" value={settings.gap} min={10} max={120} step={5} onChange={(v) => update({ gap: v })} suffix="°" />
    )}
    <Range id="ballsize" label="Dimensione palline" value={settings.ballSize} min={8} max={45} step={1} onChange={(v) => update({ ballSize: v })} />
    {settings.mode !== "escape" && (
      <Range id="damage" label="Danno collisioni" value={settings.damage} min={0.2} max={4} step={0.1} onChange={(v) => update({ damage: +v.toFixed(1) })} suffix="x" />
    )}
  </div>
);
