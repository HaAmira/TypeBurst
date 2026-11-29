import { cn } from "@/lib/utils";

export type SpeedPreset = "normal" | "fast" | "insane";

export const SPEED_PRESETS: { id: SpeedPreset; label: string; multiplier: number }[] = [
  { id: "normal", label: "Normal", multiplier: 1 },
  { id: "fast", label: "Fast", multiplier: 1.8 },
  { id: "insane", label: "Insane", multiplier: 2.8 },
];

export const speedMultiplierFor = (preset: SpeedPreset) =>
  SPEED_PRESETS.find((item) => item.id === preset)?.multiplier ?? 1;

interface Props {
  value: SpeedPreset;
  onChange: (value: SpeedPreset) => void;
  /** "compact" for the in-game header, "cards" for setup screens */
  variant?: "compact" | "cards";
}

export function SpeedSelector({ value, onChange, variant = "compact" }: Props) {
  if (variant === "cards") {
    return (
      <fieldset className="space-y-3">
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Speed
        </legend>
        <div className="grid grid-cols-3 gap-3">
          {SPEED_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={value === preset.id}
              aria-label={`${preset.label} speed`}
              onClick={() => onChange(preset.id)}
              className={cn(
                "rounded-xl border px-4 py-3 text-left transition-colors",
                value === preset.id
                  ? "border-primary bg-primary/10 shadow-[var(--shadow-neon)]"
                  : "border-border bg-surface-2/50 hover:bg-surface-2",
              )}
            >
              <span className="font-display font-semibold">{preset.label}</span>
            </button>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground">
        Speed
      </span>
      <div role="group" aria-label="Falling speed" className="flex gap-1">
        {SPEED_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={value === preset.id}
            onClick={() => onChange(preset.id)}
            className={cn(
              "rounded-lg px-2.5 py-1 font-display text-xs font-semibold uppercase tracking-wide transition-colors",
              value === preset.id
                ? "bg-primary/20 text-primary shadow-[var(--shadow-neon)]"
                : "bg-surface-2/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
