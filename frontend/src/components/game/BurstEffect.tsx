import type { BurstFx } from "@/hooks/useGameEngine";

const PARTICLES = [
  { dx: "-26px", dy: "-22px" },
  { dx: "24px", dy: "-24px" },
  { dx: "-28px", dy: "20px" },
  { dx: "26px", dy: "22px" },
  { dx: "0px", dy: "-32px" },
  { dx: "0px", dy: "30px" },
];

/** Lightweight CSS-only particle burst (no per-frame React work). */
export function BurstEffect({ burst }: { burst: BurstFx }) {
  return (
    <div
      className="pointer-events-none absolute"
      style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
      aria-hidden="true"
    >
      <span
        className="absolute -left-6 -top-6 block h-12 w-12 rounded-full border-2 border-primary"
        style={{ animation: "burst-ring 500ms ease-out forwards" }}
      />
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="absolute block h-1.5 w-1.5 rounded-full bg-accent"
          style={
            {
              "--dx": particle.dx,
              "--dy": particle.dy,
              animation: "particle-fly 550ms ease-out forwards",
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
