import type { Difficulty, GameMode } from "./types";

/** Tunable gameplay constants. All speeds are in "percent of arena height per second". */
export const GAME_CONFIG = {
  initialSpeed: 3.6,
  maxSpeed: 12,
  speedIncrement: 0.55,
  initialBalloonCount: 2,
  maxBalloonCount: 5,
  /** ms between spawn attempts at level 1 */
  spawnInterval: 1500,
  minSpawnInterval: 650,
  spawnIntervalDecrement: 180,
  /** Score needed to advance one level */
  scorePerLevel: 20,
  maxLevel: 4,
  /** Random speed jitter so balloons never fall in lockstep */
  speedJitter: 0.28,
  /** Horizontal safety margins (percent, centered on balloon x) */
  minX: 12,
  maxX: 88,
  /** Minimum horizontal gap between simultaneously visible balloons (percent) */
  minGapX: 14,
  pointsPerWord: 2,
  /** Bonus points granted every N-word streak */
  streakBonusEvery: 5,
  streakBonusPoints: 1,
} as const;

export const DIFFICULTY_MULTIPLIERS: Record<Difficulty, { speed: number; spawn: number }> = {
  easy: { speed: 0.8, spawn: 1.2 },
  medium: { speed: 1, spawn: 1 },
  hard: { speed: 1.3, spawn: 0.75 },
};

export const GAME_MODES: { id: GameMode; label: string; description: string }[] = [
  { id: "classic", label: "Classic", description: "Balanced run with a fixed timer." },
  { id: "timeattack", label: "Time Attack", description: "Faster spawns, race the clock." },
  { id: "endless", label: "Endless", description: "No timer — difficulty keeps climbing." },
];

export const DURATIONS = [30, 60, 120] as const;

export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];
