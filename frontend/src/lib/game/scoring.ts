import { DIFFICULTY_MULTIPLIERS, GAME_CONFIG } from "./config";
import type { Difficulty, GameMode, GameStats } from "./types";

/** Points awarded for bursting a balloon, including streak bonus. */
export function pointsForWord(streakAfterWord: number): number {
  const bonus =
    streakAfterWord > 0 && streakAfterWord % GAME_CONFIG.streakBonusEvery === 0
      ? GAME_CONFIG.streakBonusPoints * (streakAfterWord / GAME_CONFIG.streakBonusEvery)
      : 0;
  return GAME_CONFIG.pointsPerWord + bonus;
}

/** Keystroke accuracy as a 0-100 percentage, rounded to one decimal. */
export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.round((correctKeystrokes / totalKeystrokes) * 1000) / 10;
}

/** Standard WPM: (correct characters / 5) / minutes elapsed. */
export function calculateWPM(correctKeystrokes: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round((correctKeystrokes / 5 / minutes) * 10) / 10;
}

/** Difficulty level (1..maxLevel) derived from the current score. */
export function levelForScore(score: number, difficulty: Difficulty): number {
  const base = 1 + Math.floor(score / GAME_CONFIG.scorePerLevel);
  const offset = difficulty === "hard" ? 1 : 0;
  return Math.min(GAME_CONFIG.maxLevel, base + offset);
}

export function speedForLevel(level: number, difficulty: Difficulty): number {
  const raw = GAME_CONFIG.initialSpeed + (level - 1) * GAME_CONFIG.speedIncrement;
  const scaled = raw * DIFFICULTY_MULTIPLIERS[difficulty].speed;
  return Math.min(GAME_CONFIG.maxSpeed, scaled);
}

export function balloonCountForLevel(level: number): number {
  return Math.min(GAME_CONFIG.maxBalloonCount, GAME_CONFIG.initialBalloonCount + (level - 1));
}

export function spawnIntervalForLevel(
  level: number,
  difficulty: Difficulty,
  mode: GameMode = "classic",
): number {
  const raw = GAME_CONFIG.spawnInterval - (level - 1) * GAME_CONFIG.spawnIntervalDecrement;
  const modeMultiplier = mode === "timeattack" ? 0.7 : 1;
  const scaled = raw * DIFFICULTY_MULTIPLIERS[difficulty].spawn * modeMultiplier;
  return Math.max(GAME_CONFIG.minSpawnInterval, scaled);
}

export function createInitialStats(): GameStats {
  return {
    score: 0,
    correctWords: 0,
    missedWords: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    incorrectKeystrokes: 0,
    streak: 0,
    bestStreak: 0,
    accuracy: 100,
    wpm: 0,
    level: 1,
  };
}
