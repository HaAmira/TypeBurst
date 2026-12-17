import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Pause, Play, SquareIcon, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GameArena } from "@/components/game/GameArena";
import { GameHeader } from "@/components/game/GameHeader";
import { GameOverModal } from "@/components/game/GameOverModal";
import { GameStart } from "@/components/game/GameStart";
import { TypedOverlay } from "@/components/game/TypedOverlay";
import { SpeedSelector, speedMultiplierFor, type SpeedPreset } from "@/components/game/SpeedSelector";
import { useAuth } from "@/hooks/useAuth";
import { useGameEngine } from "@/hooks/useGameEngine";
import { playSound } from "@/lib/sound";
import { saveGameResult } from "@/services/gameService";
import type { Difficulty, GameMode, GameResult } from "@/lib/game/types";

const MODES: GameMode[] = ["classic", "timeattack", "endless"];
const LEVELS: Difficulty[] = ["easy", "medium", "hard"];
const SPEEDS: SpeedPreset[] = ["normal", "fast", "insane"];

type SaveState = "idle" | "saving" | "saved" | "error" | "anonymous";

export default function Game() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const search = useMemo(() => {
    const rawMode = searchParams.get("mode") as GameMode | null;
    const rawLevel = searchParams.get("difficulty") as Difficulty | null;
    const rawSpeed = searchParams.get("speed") as SpeedPreset | null;
    const rawDuration = Number(searchParams.get("duration"));
    return {
      mode: rawMode && MODES.includes(rawMode) ? rawMode : "classic",
      difficulty: rawLevel && LEVELS.includes(rawLevel) ? rawLevel : "medium",
      duration: rawDuration > 0 ? rawDuration : 0,
      auto: searchParams.get("auto") === "true",
      speed: rawSpeed && SPEEDS.includes(rawSpeed) ? rawSpeed : "normal",
    };
    // Only the initial query string configures the run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [mode, setMode] = useState<GameMode>(search.mode);
  const [difficulty, setDifficulty] = useState<Difficulty>(search.difficulty);
  const [duration, setDuration] = useState(search.duration > 0 ? search.duration : 60);
  const [speed, setSpeed] = useState<SpeedPreset>(search.speed);
  const [muted, setMuted] = useState(true);
  const [result, setResult] = useState<GameResult | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [runKey, setRunKey] = useState(0);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const settings = useMemo(
    () => ({ mode, difficulty, duration: mode === "endless" ? 0 : duration }),
    [mode, difficulty, duration],
  );

  const handleGameOver = useCallback(
    (gameResult: GameResult) => {
      setResult(gameResult);
      playSound("over", muted);
      if (!user) {
        setSaveState("anonymous");
        return;
      }
      setSaveState("saving");
      saveGameResult(gameResult)
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"));
    },
    [muted, user],
  );

  const engine = useGameEngine({
    settings,
    speedMultiplier: speedMultiplierFor(speed),
    onGameOver: handleGameOver,
    onBurstSound: (event) => playSound(event.streak > 0 && event.streak % 5 === 0 ? "combo" : "burst", muted),
    onErrorSound: () => playSound("error", muted),
  });

  const blurActiveButton = () => {
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement) active.blur();
  };

  const startRun = useCallback(() => {
    blurActiveButton();
    setResult(null);
    setSaveState("idle");
    playSound("start", muted);
    engine.start();
  }, [engine, muted]);

  // Auto-start when the home page hands off a configured run.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (search.auto && !autoStarted.current) {
      autoStarted.current = true;
      startRun();
    }
  }, [search.auto, startRun]);

  const running = engine.status === "running";
  const paused = engine.status === "paused";
  const configuring = engine.status === "idle" && !result;

  // Full-screen game: no page scrollbars while this route is mounted.
  useEffect(() => {
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, []);

  // Global keyboard capture — no visible input element anywhere.
  const { handleChar, handleBackspace, clearTyped } = engine;
  useEffect(() => {
    if (!running) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Backspace") {
        event.preventDefault();
        handleBackspace();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        clearTyped();
        return;
      }
      if (event.key.length === 1) {
        if (event.key === " ") event.preventDefault();
        if (event.target === mobileInputRef.current) return;
        handleChar(event.key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [running, handleChar, handleBackspace, clearTyped]);

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2 overflow-hidden px-3 py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:justify-between">
        <h1 className="truncate font-display text-lg font-bold sm:text-xl">
          {mode === "endless" ? "Endless" : mode === "timeattack" ? "Time Attack" : "Classic"} ·{" "}
          <span className="text-muted-foreground">{difficulty}</span>
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          {!configuring && (
            <SpeedSelector
              value={speed}
              onChange={(next) => {
                setSpeed(next);
                blurActiveButton();
              }}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMuted((value) => !value);
              blurActiveButton();
            }}
            aria-pressed={!muted}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </Button>
          {running && (
            <Button variant="secondary" size="sm" onClick={engine.pause}>
              <Pause size={16} aria-hidden="true" /> Pause
            </Button>
          )}
          {paused && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                blurActiveButton();
                engine.resume();
              }}
            >
              <Play size={16} aria-hidden="true" /> Resume
            </Button>
          )}
          {(running || paused) && (
            <Button variant="outline" size="sm" onClick={engine.endGame}>
              <SquareIcon size={16} aria-hidden="true" /> End
            </Button>
          )}
        </div>
      </div>

      {configuring ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <GameStart
            mode={mode}
            difficulty={difficulty}
            duration={duration}
            speed={speed}
            onModeChange={setMode}
            onDifficultyChange={setDifficulty}
            onDurationChange={setDuration}
            onSpeedChange={setSpeed}
            onStart={startRun}
            startLabel="Start"
          />
        </div>
      ) : (
        <>
          <GameHeader
            stats={engine.stats}
            secondsLeft={engine.secondsLeft}
            elapsed={engine.elapsed}
            endless={settings.duration === 0}
          />

          <div
            className="flex min-h-0 flex-1 flex-col"
            onClick={() => {
              if (running) mobileInputRef.current?.focus();
            }}
          >
            <input
              ref={mobileInputRef}
              type="text"
              value={engine.typed}
              onChange={(event) => {
                const next = event.target.value;
                if (next.length < engine.typed.length) {
                  const diff = engine.typed.length - next.length;
                  for (let i = 0; i < diff; i += 1) handleBackspace();
                  return;
                }
                const added = next.startsWith(engine.typed) ? next.slice(engine.typed.length) : next;
                for (const char of added) handleChar(char);
              }}
              aria-label="Type balloon words"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              className="sr-only"
            />
            <GameArena
              key={runKey}
              arenaRef={engine.arenaRef}
              balloons={engine.balloons}
              bursts={engine.bursts}
              activeId={engine.activeId}
              typed={engine.typed}
              register={engine.registerBalloonNode}
              overlay={
                <>
                  {(running || paused) && (
                    <TypedOverlay
                      typed={engine.typed}
                      hasError={engine.hasError}
                      target={engine.activeBalloon?.word ?? null}
                    />
                  )}
                  {paused && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/70 backdrop-blur-sm">
                      <p className="font-display text-2xl font-bold">Paused</p>
                    </div>
                  )}
                  {result && (
                    <div className="absolute inset-0 z-30 overflow-y-auto">
                      <GameOverModal
                        result={result}
                        saveState={saveState}
                        onPlayAgain={() => {
                          setRunKey((value) => value + 1);
                          startRun();
                        }}
                        onChangeMode={() => {
                          engine.reset();
                          setResult(null);
                          setSaveState("idle");
                          navigate("/game");
                        }}
                      />
                    </div>
                  )}
                </>
              }
            />
          </div>

          <p className="shrink-0 text-center text-[11px] text-muted-foreground/70">
            Just type — finish a word to burst its balloon. Backspace edits, Esc clears.
          </p>
        </>
      )}
    </main>
  );
}
