import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { GameEngine, type EngineStatus } from "@/lib/game/engine";
import { createInitialStats } from "@/lib/game/scoring";
import type { Balloon, BurstEvent, GameResult, GameSettings, GameStats } from "@/lib/game/types";

export interface BurstFx {
  id: string;
  x: number;
  y: number;
  hue: number;
}

interface Options {
  settings: GameSettings;
  /** Player-selected fall-speed multiplier (normal / fast / insane). */
  speedMultiplier?: number;
  onGameOver?: (result: GameResult) => void;
  onBurstSound?: (event: BurstEvent) => void;
  onErrorSound?: () => void;
}

/**
 * React binding for {@link GameEngine}.
 *
 * Positions are written straight to the DOM every animation frame, so falling
 * balloons never trigger a React re-render. React state only changes when a
 * balloon spawns / bursts / is missed, when stats change, or when typing changes.
 */
export function useGameEngine({
  settings,
  speedMultiplier = 1,
  onGameOver,
  onBurstSound,
  onErrorSound,
}: Options) {
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [stats, setStats] = useState<GameStats>(createInitialStats);
  const [typed, setTyped] = useState("");
  const [hasError, setHasError] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [secondsLeft, setSecondsLeft] = useState(settings.duration);
  const [elapsed, setElapsed] = useState(0);
  const [bursts, setBursts] = useState<BurstFx[]>([]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef(new Map<string, HTMLElement>());
  const engineRef = useRef<GameEngine | null>(null);
  const burstTimersRef = useRef<number[]>([]);
  /** True while a run is meant to be in progress (survives dev remounts). */
  const runningRef = useRef(false);

  const clearBurstTimers = useCallback(() => {
    for (const timer of burstTimersRef.current) window.clearTimeout(timer);
    burstTimersRef.current = [];
  }, []);

  const callbacksRef = useRef({ onGameOver, onBurstSound, onErrorSound });
  callbacksRef.current = { onGameOver, onBurstSound, onErrorSound };

  const settingsKey = `${settings.mode}|${settings.difficulty}|${settings.duration}`;

  useEffect(() => {
    const engine = new GameEngine(settings, {
      onBalloons: setBalloons,
      onStats: setStats,
      onActive: setActiveId,
      onStatus: setStatus,
      onTyped: (value, error) => {
        setTyped(value);
        setHasError(error);
      },
      onTime: (left, elapsedSeconds) => {
        setSecondsLeft(left);
        setElapsed(elapsedSeconds);
      },
      onFrame: (list) => {
        const arena = arenaRef.current;
        if (!arena) return;
        const height = arena.clientHeight;
        for (const balloon of list) {
          const node = nodesRef.current.get(balloon.id);
          if (node) {
            node.style.transform = `translate3d(0, ${(balloon.y / 100) * height}px, 0)`;
          }
        }
      },
      onBurst: (event) => {
        callbacksRef.current.onBurstSound?.(event);
        const fx: BurstFx = {
          id: `${event.balloon.id}-${event.balloon.spawnTime}`,
          x: event.balloon.x,
          y: event.balloon.y,
          hue: event.balloon.hue,
        };
        setBursts((prev) => [...prev.slice(-5), fx]);
        const timer = window.setTimeout(() => {
          burstTimersRef.current = burstTimersRef.current.filter((id) => id !== timer);
          setBursts((prev) => prev.filter((item) => item.id !== fx.id));
        }, 600);
        burstTimersRef.current.push(timer);
      },
      onError: () => callbacksRef.current.onErrorSound?.(),
      onGameOver: (result) => {
        runningRef.current = false;
        callbacksRef.current.onGameOver?.(result);
      },
    });

    engineRef.current = engine;
    engine.setSpeedMultiplier(speedMultiplier);
    if (!runningRef.current) {
      setSecondsLeft(settings.duration);
      setElapsed(0);
    }
    // A remount (React StrictMode in development) recreates the engine mid-run;
    // restart it so the arena never freezes with stale balloons on screen.
    if (runningRef.current) engine.start();
    return () => {
      clearBurstTimers();
      engine.dispose();
      engineRef.current = null;
      nodesRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsKey]);

  // Speed changes apply live: new balloons and the ones already falling.
  useEffect(() => {
    engineRef.current?.setSpeedMultiplier(speedMultiplier);
  }, [speedMultiplier]);

  const registerBalloonNode = useCallback((id: string, node: HTMLElement | null) => {
    if (node) {
      nodesRef.current.set(id, node);
      const balloon = engineRef.current?.getBalloons().find((b) => b.id === id);
      const height = arenaRef.current?.clientHeight ?? 0;
      if (balloon && height > 0) {
        node.style.transform = `translate3d(0, ${(balloon.y / 100) * height}px, 0)`;
      }
    } else {
      nodesRef.current.delete(id);
    }
  }, []);

  const start = useCallback(() => {
    clearBurstTimers();
    setBursts([]);
    runningRef.current = true;
    engineRef.current?.start();
  }, [clearBurstTimers]);
  const pause = useCallback(() => engineRef.current?.pause(), []);
  const resume = useCallback(() => engineRef.current?.resume(), []);
  const endGame = useCallback(() => {
    runningRef.current = false;
    engineRef.current?.endGame();
  }, []);
  const reset = useCallback(() => {
    runningRef.current = false;
    clearBurstTimers();
    setBursts([]);
    engineRef.current?.reset();
  }, [clearBurstTimers]);


  const handleChar = useCallback((char: string) => engineRef.current?.handleChar(char), []);
  const handleBackspace = useCallback(() => engineRef.current?.handleBackspace(), []);
  const clearTyped = useCallback(() => engineRef.current?.clearTyped(), []);

  const activeBalloon = useMemo(
    () => balloons.find((balloon) => balloon.id === activeId) ?? null,
    [balloons, activeId],
  );

  return {
    arenaRef,
    registerBalloonNode,
    balloons,
    bursts,
    stats,
    typed,
    hasError,
    activeId,
    activeBalloon,
    status,
    secondsLeft,
    elapsed,
    start,
    pause,
    resume,
    endGame,
    reset,
    handleChar,
    handleBackspace,
    clearTyped,
  };
}
