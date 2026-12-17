import { memo, useCallback } from "react";

import { cn } from "@/lib/utils";
import type { Balloon as BalloonModel } from "@/lib/game/types";

const HUES = [
  "from-cyan-400/90 to-sky-600/90",
  "from-fuchsia-400/90 to-purple-600/90",
  "from-lime-300/90 to-emerald-600/90",
  "from-amber-300/90 to-orange-600/90",
  "from-rose-400/90 to-red-600/90",
];

interface Props {
  balloon: BalloonModel;
  isActive: boolean;
  typed: string;
  register: (id: string, node: HTMLElement | null) => void;
}

function BalloonComponent({ balloon, isActive, typed, register }: Props) {
  const ref = useCallback(
    (node: HTMLDivElement | null) => register(balloon.id, node),
    [balloon.id, register],
  );

  const matched = isActive ? typed.length : 0;
  const gradient = HUES[balloon.hue % HUES.length];

  return (
    <div
      ref={ref}
      className="absolute top-0 will-change-transform"
      style={{ left: `${balloon.x}%` }}
      aria-hidden="true"
    >
      <div className="-translate-x-1/2">
        <div className={cn("flex flex-col items-center animate-sway", !isActive && "opacity-80")}>
          <div
            className={cn(
              "relative h-12 w-10 rounded-[50%_50%_45%_45%] bg-gradient-to-b shadow-lg sm:h-14 sm:w-12",
              gradient,
              isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            )}
          >
            <span className="absolute left-2 top-2 h-3 w-2 rounded-full bg-white/50 blur-[1px]" />
            <span className="absolute -bottom-3 left-1/2 h-3 w-px -translate-x-1/2 bg-white/40" />
          </div>
          <span
            className={cn(
              "mt-3 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-xs font-semibold tracking-wide backdrop-blur-sm sm:text-sm",
              isActive
                ? "bg-primary/15 text-foreground shadow-[var(--shadow-neon)]"
                : "bg-background/60 text-muted-foreground",
            )}
          >
            <span className="text-primary">{balloon.word.slice(0, matched)}</span>
            <span>{balloon.word.slice(matched)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export const Balloon = memo(BalloonComponent);
