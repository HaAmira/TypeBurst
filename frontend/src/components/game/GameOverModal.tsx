import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import type { GameResult } from "@/lib/game/types";

interface Props {
  result: GameResult;
  saveState: "idle" | "saving" | "saved" | "error" | "anonymous";
  onPlayAgain: () => void;
  onChangeMode: () => void;
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-surface-2/60 px-3 py-2">
      <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <span className="font-display text-lg font-semibold">{value}</span>
    </div>
  );
}

export function GameOverModal({ result, saveState, onPlayAgain, onChangeMode }: Props) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-w-lg space-y-5 rounded-3xl p-6">
        <div className="text-center">
          <h2 id="game-over-title" className="neon-text font-display text-3xl font-bold">
            Game Over
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.mode} · {result.difficulty} · {Math.round(result.playedSeconds)}s
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Row label="Score" value={result.score} />
          <Row label="WPM" value={result.wpm} />
          <Row label="Accuracy" value={`${result.accuracy}%`} />
          <Row label="Best streak" value={result.bestStreak} />
          <Row label="Correct words" value={result.correctWords} />
          <Row label="Missed words" value={result.missedWords} />
          <Row label="Keystrokes" value={result.totalKeystrokes} />
          <Row label="Correct keys" value={result.correctKeystrokes} />
        </div>

        <p className="text-center text-xs" aria-live="polite">
          {saveState === "saving" && <span className="text-muted-foreground">Saving result…</span>}
          {saveState === "saved" && (
            <span className="text-[color:var(--lime)]">Result saved to your profile.</span>
          )}
          {saveState === "error" && (
            <span className="text-destructive">Unable to save game result.</span>
          )}
          {saveState === "anonymous" && (
            <span className="text-muted-foreground">
              <Link to="/auth" className="text-primary underline">
                Sign in
              </Link>{" "}
              to save scores and join the leaderboard.
            </span>
          )}
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button onClick={onPlayAgain}>Play again</Button>
          <Button variant="secondary" onClick={onChangeMode}>
            Change mode
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/statistics">View statistics</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/leaderboard">Leaderboard</Link>
          </Button>
        </div>

        <Button variant="outline" className="w-full" asChild>
          <Link to="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
