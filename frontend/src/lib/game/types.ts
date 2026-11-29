export type Difficulty = "easy" | "medium" | "hard";
export type GameMode = "classic" | "timeattack" | "endless";
export type BalloonStatus = "falling" | "burst" | "missed";

export interface Balloon {
  /** Unique id, e.g. "balloon-12" */
  id: string;
  word: string;
  /** Horizontal position, percentage of the arena width (0-100) */
  x: number;
  /** Vertical position, percentage of the arena height (0-100) */
  y: number;
  /** Falling speed in percent of arena height per second */
  speed: number;
  /** Timestamp (ms) the balloon was spawned */
  spawnTime: number;
  status: BalloonStatus;
  /** Visual accent index for a stable balloon colour */
  hue: number;
}

export interface GameStats {
  score: number;
  correctWords: number;
  missedWords: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  wpm: number;
  level: number;
}

export interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  /** Duration in seconds; 0 means endless */
  duration: number;
}

export interface GameResult extends GameStats, GameSettings {
  /** Seconds actually played */
  playedSeconds: number;
}

export interface BurstEvent {
  balloon: Balloon;
  points: number;
  streak: number;
}
