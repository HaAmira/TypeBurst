import { GAME_CONFIG } from "./config";
import {
  balloonCountForLevel,
  calculateAccuracy,
  calculateWPM,
  createInitialStats,
  levelForScore,
  pointsForWord,
  spawnIntervalForLevel,
  speedForLevel,
} from "./scoring";
import type {
  Balloon,
  BurstEvent,
  GameResult,
  GameSettings,
  GameStats,
} from "./types";
import { levelOffsetForDifficulty, pickWord } from "./words";

export type EngineStatus = "idle" | "running" | "paused" | "over";

export interface EngineCallbacks {
  /** Structural change: a balloon spawned, burst or was missed. */
  onBalloons?: (balloons: Balloon[]) => void;
  /** Called every animation frame with mutated balloon positions (no React state). */
  onFrame?: (balloons: readonly Balloon[]) => void;
  onStats?: (stats: GameStats) => void;
  onTyped?: (typed: string, hasError: boolean) => void;
  onActive?: (activeId: string | null) => void;
  onTime?: (secondsLeft: number, elapsedSeconds: number) => void;
  onBurst?: (event: BurstEvent) => void;
  onMiss?: (balloon: Balloon) => void;
  onError?: () => void;
  onGameOver?: (result: GameResult) => void;
  onStatus?: (status: EngineStatus) => void;
}

/**
 * Framework-agnostic game engine. It owns every piece of gameplay state:
 * balloons, positions, typing buffer, timer, difficulty and score.
 * The UI only renders what the engine reports through callbacks.
 */
export class GameEngine {
  private settings: GameSettings;
  /** Player-selected fall-speed multiplier (normal / fast / insane). */
  private speedMultiplier = 1;
  private callbacks: EngineCallbacks;

  private balloons: Balloon[] = [];
  private stats: GameStats = createInitialStats();
  private typed = "";
  private activeId: string | null = null;
  private status: EngineStatus = "idle";

  private rafId: number | null = null;
  private lastFrame = 0;
  private elapsedMs = 0;
  private sinceSpawnMs = 0;
  private lastReportedSecond = -1;
  private idCounter = 0;

  constructor(settings: GameSettings, callbacks: EngineCallbacks = {}) {
    this.settings = settings;
    this.callbacks = callbacks;
  }

  // ---------------------------------------------------------------- lifecycle

  start() {
    this.balloons = [];
    this.stats = createInitialStats();
    this.stats.level = levelForScore(0, this.settings.difficulty);
    this.typed = "";
    this.activeId = null;
    this.elapsedMs = 0;
    this.sinceSpawnMs = 0;
    this.lastReportedSecond = -1;
    this.idCounter = 0;

    for (let i = 0; i < GAME_CONFIG.initialBalloonCount; i += 1) {
      this.spawnBalloon(-i * 18);
    }

    this.setStatus("running");
    this.emitBalloons();
    this.emitStats();
    this.emitTyped();
    this.callbacks.onActive?.(null);
    this.emitTime();
    this.loop();
  }

  pause() {
    if (this.status !== "running") return;
    this.stopLoop();
    this.setStatus("paused");
  }

  resume() {
    if (this.status !== "paused") return;
    this.setStatus("running");
    this.loop();
  }

  endGame() {
    if (this.status === "over") return;
    this.stopLoop();
    this.setStatus("over");
    this.refreshDerivedStats();
    this.emitStats();
    this.callbacks.onGameOver?.(this.getResult());
  }

  reset() {
    this.stopLoop();
    this.balloons = [];
    this.stats = createInitialStats();
    this.typed = "";
    this.activeId = null;
    this.elapsedMs = 0;
    this.sinceSpawnMs = 0;
    this.lastReportedSecond = -1;
    this.idCounter = 0;
    this.setStatus("idle");
    this.emitBalloons();
    this.emitStats();
    this.emitTyped();
    this.callbacks.onActive?.(null);
    this.emitTime();
  }

  dispose() {
    this.stopLoop();
    this.callbacks = {};
  }

  // ------------------------------------------------------------------ getters

  getStatus() {
    return this.status;
  }

  getBalloons(): readonly Balloon[] {
    return this.balloons;
  }

  getStats(): GameStats {
    return { ...this.stats };
  }

  getResult(): GameResult {
    return {
      ...this.stats,
      ...this.settings,
      playedSeconds: Math.round(this.elapsedMs / 100) / 10,
    };
  }

  // -------------------------------------------------------------------- input

  /** Handles a single printable character. Returns true when it matched. */
  handleChar(rawChar: string): boolean {
    if (this.status !== "running") return false;
    const char = rawChar.length === 1 ? rawChar.toLowerCase() : "";
    if (!char || char === " ") return false;

    const next = this.typed + char;
    const target = this.resolveTarget(next);

    this.stats.totalKeystrokes += 1;

    if (!target) {
      // Wrong key: count it, keep the buffer so the player sees the mistake.
      this.stats.incorrectKeystrokes += 1;
      this.typed = next;
      this.refreshDerivedStats();
      this.emitTyped();
      this.emitStats();
      this.callbacks.onError?.();
      return false;
    }

    this.stats.correctKeystrokes += 1;
    this.typed = next;
    this.setActive(target.id);

    if (target.word === next) {
      this.burstBalloon(target);
      return true;
    }

    this.refreshDerivedStats();
    this.emitTyped();
    this.emitStats();
    return true;
  }

  handleBackspace() {
    if (this.status !== "running" || this.typed.length === 0) return;
    this.typed = this.typed.slice(0, -1);
    const target = this.typed ? this.resolveTarget(this.typed) : null;
    this.setActive(target ? target.id : null);
    this.emitTyped();
  }

  clearTyped() {
    if (this.typed === "") return;
    this.typed = "";
    this.setActive(null);
    this.emitTyped();
  }

  /**
   * Target selection rule:
   * 1. Keep the currently active balloon while it still matches the prefix.
   * 2. Otherwise pick every falling balloon whose word starts with the prefix
   *    and choose the one closest to the bottom (largest y); ties are broken by
   *    the earliest spawn time.
   */
  private resolveTarget(prefix: string): Balloon | null {
    const active = this.balloons.find((b) => b.id === this.activeId && b.status === "falling");
    if (active && active.word.startsWith(prefix)) return active;

    const candidates = this.balloons.filter(
      (b) => b.status === "falling" && b.word.startsWith(prefix),
    );
    if (candidates.length === 0) return null;

    return candidates.reduce((best, current) => {
      if (current.y > best.y) return current;
      if (current.y === best.y && current.spawnTime < best.spawnTime) return current;
      return best;
    });
  }

  // -------------------------------------------------------------------- speed

  /**
   * Sets the player-selected fall-speed multiplier. Applies to newly spawned
   * balloons *and* rescales balloons that are already falling.
   */
  setSpeedMultiplier(next: number) {
    if (next <= 0 || next === this.speedMultiplier) return;
    const ratio = next / this.speedMultiplier;
    this.speedMultiplier = next;
    for (const balloon of this.balloons) balloon.speed *= ratio;
  }

  getSpeedMultiplier() {
    return this.speedMultiplier;
  }

  // ----------------------------------------------------------------- balloons

  spawnBalloon(startY = 0) {
    const level = this.stats.level;
    const wordLevel = Math.min(
      GAME_CONFIG.maxLevel,
      level + levelOffsetForDifficulty(this.settings.difficulty),
    );
    const used = new Set(this.balloons.filter((b) => b.status === "falling").map((b) => b.word));
    const word = pickWord(wordLevel, used);
    const speedBase = speedForLevel(level, this.settings.difficulty);
    const jitter = 1 + (Math.random() * 2 - 1) * GAME_CONFIG.speedJitter;

    this.idCounter += 1;
    const balloon: Balloon = {
      id: `balloon-${this.idCounter}`,
      word,
      x: this.pickX(),
      y: startY,
      speed: Math.max(1.5, speedBase * jitter) * this.speedMultiplier,
      spawnTime: Date.now(),
      status: "falling",
      hue: this.idCounter % 5,
    };
    this.balloons.push(balloon);
    return balloon;
  }

  /** Chooses an x position that avoids overlapping visible balloons when possible. */
  private pickX(): number {
    const { minX, maxX, minGapX } = GAME_CONFIG;
    const occupied = this.balloons.filter((b) => b.status === "falling" && b.y < 35).map((b) => b.x);
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const candidate = minX + Math.random() * (maxX - minX);
      if (occupied.every((x) => Math.abs(x - candidate) >= minGapX)) return candidate;
    }
    return minX + Math.random() * (maxX - minX);
  }

  removeBalloon(id: string) {
    this.balloons = this.balloons.filter((b) => b.id !== id);
  }

  private burstBalloon(balloon: Balloon) {
    balloon.status = "burst";
    this.stats.streak += 1;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);
    const points = pointsForWord(this.stats.streak);
    this.stats.score += points;
    this.stats.correctWords += 1;
    this.stats.level = levelForScore(this.stats.score, this.settings.difficulty);

    this.removeBalloon(balloon.id);
    this.typed = "";
    this.setActive(null);
    this.spawnBalloon();

    this.refreshDerivedStats();
    this.emitBalloons();
    this.emitStats();
    this.emitTyped();
    this.callbacks.onBurst?.({ balloon, points, streak: this.stats.streak });
  }

  private missBalloon(balloon: Balloon) {
    balloon.status = "missed";
    this.stats.missedWords += 1;
    this.stats.streak = 0;
    this.removeBalloon(balloon.id);

    if (this.activeId === balloon.id) {
      this.typed = "";
      this.setActive(null);
      this.emitTyped();
    }

    this.spawnBalloon();
    this.refreshDerivedStats();
    this.emitBalloons();
    this.emitStats();
    this.callbacks.onMiss?.(balloon);
  }

  // --------------------------------------------------------------- game loop

  private loop = () => {
    // No animation frames outside the browser (SSR / unit tests): the
    // simulation is then driven manually through `tick()`.
    if (typeof requestAnimationFrame !== "function") return;
    this.lastFrame = performance.now();
    const step = (now: number) => {
      if (this.status !== "running") return;
      const dt = Math.min(80, now - this.lastFrame); // clamp big tab-switch gaps
      this.lastFrame = now;
      this.tick(dt);
      if (this.status === "running") {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  };

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Advances the simulation by `dt` milliseconds. Exposed for tests. */
  tick(dt: number) {
    this.elapsedMs += dt;
    this.sinceSpawnMs += dt;

    const seconds = dt / 1000;
    for (const balloon of [...this.balloons]) {
      if (balloon.status !== "falling") continue;
      balloon.y += balloon.speed * seconds;
      if (balloon.y >= 84) {
        this.missBalloon(balloon);
      }
    }

    const level = this.stats.level;
    const wanted = balloonCountForLevel(level);
    const alive = this.balloons.filter((b) => b.status === "falling").length;
    if (
      alive < wanted &&
      this.sinceSpawnMs >=
        spawnIntervalForLevel(level, this.settings.difficulty, this.settings.mode)
    ) {
      this.sinceSpawnMs = 0;
      this.spawnBalloon();
      this.emitBalloons();
    }

    this.callbacks.onFrame?.(this.balloons);

    const elapsedSeconds = Math.floor(this.elapsedMs / 1000);
    if (elapsedSeconds !== this.lastReportedSecond) {
      this.lastReportedSecond = elapsedSeconds;
      this.refreshDerivedStats();
      this.emitStats();
      this.emitTime();
      if (this.settings.duration > 0 && elapsedSeconds >= this.settings.duration) {
        this.endGame();
      }
    }
  }

  // ---------------------------------------------------------------- emitters

  private refreshDerivedStats() {
    this.stats.accuracy = calculateAccuracy(this.stats.correctKeystrokes, this.stats.totalKeystrokes);
    this.stats.wpm = calculateWPM(this.stats.correctKeystrokes, this.elapsedMs / 1000);
  }

  private setStatus(status: EngineStatus) {
    this.status = status;
    this.callbacks.onStatus?.(status);
  }

  private setActive(id: string | null) {
    if (this.activeId === id) return;
    this.activeId = id;
    this.callbacks.onActive?.(id);
  }

  private emitBalloons() {
    this.callbacks.onBalloons?.(this.balloons.map((b) => ({ ...b })));
  }

  private emitStats() {
    this.callbacks.onStats?.({ ...this.stats });
  }

  private emitTyped() {
    const target = this.typed ? this.resolveTarget(this.typed) : null;
    this.callbacks.onTyped?.(this.typed, this.typed.length > 0 && !target);
  }

  private emitTime() {
    const elapsed = Math.floor(this.elapsedMs / 1000);
    const left = this.settings.duration > 0 ? Math.max(0, this.settings.duration - elapsed) : 0;
    this.callbacks.onTime?.(left, elapsed);
  }
}
