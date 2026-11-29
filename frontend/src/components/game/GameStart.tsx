import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SpeedSelector, type SpeedPreset } from "@/components/game/SpeedSelector";
import { DIFFICULTIES, DURATIONS, GAME_MODES } from "@/lib/game/config";
import type { Difficulty, GameMode } from "@/lib/game/types";

interface Props {
  mode: GameMode;
  difficulty: Difficulty;
  duration: number;
  speed: SpeedPreset;
  onModeChange: (mode: GameMode) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onDurationChange: (duration: number) => void;
  onSpeedChange: (speed: SpeedPreset) => void;
  onStart: () => void;
  startLabel?: string;
}

function Option({
  selected,
  children,
  onClick,
  label,
}: {
  selected: boolean;
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={cn(
        "rounded-xl border px-4 py-3 text-left transition-colors",
        selected
          ? "border-primary bg-primary/10 shadow-[var(--shadow-neon)]"
          : "border-border bg-surface-2/50 hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}

export function GameStart({
  mode,
  difficulty,
  duration,
  speed,
  onModeChange,
  onDifficultyChange,
  onDurationChange,
  onSpeedChange,
  onStart,
  startLabel = "Start game",
}: Props) {
  const timed = mode !== "endless";

  return (
    <div className="glass-panel space-y-6 rounded-3xl p-6 sm:p-8">
      <fieldset className="space-y-3">
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Mode</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {GAME_MODES.map((item) => (
            <Option
              key={item.id}
              selected={mode === item.id}
              onClick={() => onModeChange(item.id)}
              label={`${item.label} mode`}
            >
              <span className="block font-display font-semibold">{item.label}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>
            </Option>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Difficulty
        </legend>
        <div className="grid grid-cols-3 gap-3">
          {DIFFICULTIES.map((item) => (
            <Option
              key={item.id}
              selected={difficulty === item.id}
              onClick={() => onDifficultyChange(item.id)}
              label={`${item.label} difficulty`}
            >
              <span className="font-display font-semibold">{item.label}</span>
            </Option>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3" disabled={!timed}>
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Duration
        </legend>
        <div className={cn("grid grid-cols-3 gap-3", !timed && "opacity-40")}>
          {DURATIONS.map((value) => (
            <Option
              key={value}
              selected={timed && duration === value}
              onClick={() => onDurationChange(value)}
              label={`${value} second game`}
            >
              <span className="font-display font-semibold">{value}s</span>
            </Option>
          ))}
        </div>
        {!timed && (
          <p className="text-xs text-muted-foreground">
            Endless mode has no timer — play until you decide to stop.
          </p>
        )}
      </fieldset>

      <SpeedSelector variant="cards" value={speed} onChange={onSpeedChange} />

      <Button size="lg" className="w-full gap-2 text-base" onClick={onStart}>
        <Play size={18} aria-hidden="true" />
        {startLabel}
      </Button>
    </div>
  );
}
