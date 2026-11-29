import { Balloon } from "./Balloon";
import { BurstEffect } from "./BurstEffect";
import type { BurstFx } from "@/hooks/useGameEngine";
import type { Balloon as BalloonModel } from "@/lib/game/types";

interface Props {
  arenaRef: React.RefObject<HTMLDivElement | null>;
  balloons: BalloonModel[];
  bursts: BurstFx[];
  activeId: string | null;
  typed: string;
  register: (id: string, node: HTMLElement | null) => void;
  overlay?: React.ReactNode;
}

export function GameArena({ arenaRef, balloons, bursts, activeId, typed, register, overlay }: Props) {
  return (
    <div
      ref={arenaRef}
      role="region"
      aria-label="Balloon game area"
      className="arena-surface relative h-full w-full min-h-0 flex-1 overflow-hidden rounded-2xl border border-border"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-destructive/20 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-destructive/50" />

      {balloons.map((balloon) => (
        <Balloon
          key={balloon.id}
          balloon={balloon}
          isActive={balloon.id === activeId}
          typed={typed}
          register={register}
        />
      ))}

      {bursts.map((burst) => (
        <BurstEffect key={burst.id} burst={burst} />
      ))}

      {overlay}
    </div>
  );
}
