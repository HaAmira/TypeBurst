import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, Gamepad2, Trophy, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GameStart } from "@/components/game/GameStart";
import type { SpeedPreset } from "@/components/game/SpeedSelector";
import { TOTAL_WORD_COUNT } from "@/lib/game/words";
import type { Difficulty, GameMode } from "@/lib/game/types";

export default function Home() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<GameMode>("classic");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [duration, setDuration] = useState(60);
  const [speed, setSpeed] = useState<SpeedPreset>("normal");

  const start = () => {
    const params = new URLSearchParams({
      mode,
      difficulty,
      duration: String(mode === "endless" ? 0 : duration),
      auto: "true",
      speed,
    });
    navigate(`/game?${params.toString()}`);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <section className="text-center">
        <h1 className="neon-text font-display text-5xl font-bold sm:text-6xl">TypeBurst</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Improve your typing speed by playing. Balloons fall, you type — they burst.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" asChild>
            <Link to={`/game?mode=endless&difficulty=easy&auto=false&speed=${speed}`}>
              <Gamepad2 size={16} aria-hidden="true" /> Practice mode
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/leaderboard">
              <Trophy size={16} aria-hidden="true" /> Leaderboard
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/statistics">
              <BarChart3 size={16} aria-hidden="true" /> Statistics
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/profile">
              <User size={16} aria-hidden="true" /> Profile
            </Link>
          </Button>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="sr-only">Game setup</h2>
        <GameStart
          mode={mode}
          difficulty={difficulty}
          duration={duration}
          speed={speed}
          onModeChange={setMode}
          onDifficultyChange={setDifficulty}
          onDurationChange={setDuration}
          onSpeedChange={setSpeed}
          onStart={start}
        />
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { title: "Live metrics", body: "Score, accuracy, WPM, streak and timer update as you play." },
          { title: "Adaptive difficulty", body: "More balloons, faster falls and longer words as your score climbs." },
          { title: `${TOTAL_WORD_COUNT}+ words`, body: "Beginner to advanced, plus programming and technology sets." },
        ].map((card) => (
          <article key={card.title} className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold">{card.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{card.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
