import { Flame, Gauge, Target, Timer, Trophy } from "lucide-react";

import type { GameStats } from "@/lib/game/types";

interface Props {
  stats: GameStats;
  secondsLeft: number;
  elapsed: number;
  endless: boolean;
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-2">
      <span className="text-primary" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        <span className="block truncate font-display text-base font-semibold leading-tight">
          {value}
        </span>
      </span>
    </div>
  );
}

export function GameHeader({ stats, secondsLeft, elapsed, endless }: Props) {
  return (
    <section
      aria-label="Game statistics"
      aria-live="polite"
      className="glass-panel flex flex-wrap gap-2 rounded-2xl p-2"
    >
      <Stat icon={<Trophy size={18} />} label="Score" value={stats.score} />
      <Stat icon={<Target size={18} />} label="Accuracy" value={`${stats.accuracy}%`} />
      <Stat icon={<Gauge size={18} />} label="WPM" value={stats.wpm} />
      <Stat
        icon={<Timer size={18} />}
        label={endless ? "Elapsed" : "Time left"}
        value={endless ? `${elapsed}s` : `${secondsLeft}s`}
      />
      <Stat icon={<Flame size={18} />} label="Streak" value={`${stats.streak}x`} />
    </section>
  );
}
