import { cn } from "@/lib/utils";

interface Props {
  typed: string;
  hasError: boolean;
  target: string | null;
}

/**
 * Floating, borderless display of the current typing buffer. It sits above the
 * bottom of the arena and never takes layout space (absolutely positioned).
 */
export function TypedOverlay({ typed, hasError, target }: Props) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex flex-col items-center gap-1 px-4 text-center"
    >
      <p
        className={cn(
          "font-mono text-3xl font-bold uppercase tracking-[0.2em] drop-shadow-[0_0_18px_rgba(0,0,0,0.6)] sm:text-4xl",
          typed.length === 0 && "text-muted-foreground/30",
          typed.length > 0 && !hasError && "text-primary/80",
          hasError && "text-destructive/80",
        )}
      >
        {typed.length === 0 ? "start typing…" : typed}
      </p>
      {target && !hasError && (
        <p className="font-mono text-xs tracking-widest text-muted-foreground/60">{target}</p>
      )}
      {hasError && (
        <p className="text-xs text-destructive/70">No match — press Backspace or Esc</p>
      )}
    </div>
  );
}
