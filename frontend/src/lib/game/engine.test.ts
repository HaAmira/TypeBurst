import { describe, expect, it } from "vitest";

import { GameEngine } from "./engine";
import {
  calculateAccuracy,
  calculateWPM,
  levelForScore,
  pointsForWord,
  spawnIntervalForLevel,
} from "./scoring";
import { pickWord, TOTAL_WORD_COUNT, WORDS } from "./words";
import type { GameSettings } from "./types";

const settings: GameSettings = { mode: "classic", difficulty: "medium", duration: 60 };

function typeWord(engine: GameEngine, word: string) {
  for (const char of word) engine.handleChar(char);
}

describe("scoring", () => {
  it("awards a streak bonus every fifth word", () => {
    expect(pointsForWord(1)).toBeLessThan(pointsForWord(5));
  });

  it("computes accuracy and WPM", () => {
    expect(calculateAccuracy(9, 10)).toBe(90);
    expect(calculateAccuracy(0, 0)).toBe(100);
    expect(calculateWPM(50, 60)).toBe(10);
  });

  it("raises the level as the score grows", () => {
    expect(levelForScore(0, "medium")).toBeLessThan(levelForScore(500, "medium"));
  });

  it("spawns faster in timeattack mode than classic mode", () => {
    expect(spawnIntervalForLevel(1, "medium", "timeattack")).toBeLessThan(
      spawnIntervalForLevel(1, "medium", "classic"),
    );
  });
});

describe("words", () => {
  it("ships a large word list", () => {
    expect(TOTAL_WORD_COUNT).toBeGreaterThanOrEqual(300);
  });

  it("never repeats a word that is already on screen", () => {
    const used = new Set([pickWord(1, new Set())]);
    expect(used.has(pickWord(1, used))).toBe(false);
  });

  it("contains no duplicate words across categories", () => {
    const all = Object.values(WORDS).flat();
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("GameEngine", () => {
  it("spawns non-overlapping balloons on start", () => {
    const engine = new GameEngine(settings);
    engine.start();
    const balloons = engine.getBalloons();
    expect(balloons.length).toBeGreaterThanOrEqual(2);
    const words = new Set(balloons.map((balloon) => balloon.word));
    expect(words.size).toBe(balloons.length);
    engine.dispose();
  });

  it("bursts a balloon and scores when its word is typed", () => {
    const engine = new GameEngine(settings);
    engine.start();
    const target = engine.getBalloons()[0]!;
    typeWord(engine, target.word);

    const stats = engine.getStats();
    expect(stats.correctWords).toBe(1);
    expect(stats.score).toBeGreaterThan(0);
    expect(stats.streak).toBe(1);
    expect(engine.getBalloons().some((balloon) => balloon.id === target.id)).toBe(false);
    engine.dispose();
  });

  it("counts an incorrect keystroke when no balloon matches", () => {
    const engine = new GameEngine(settings);
    engine.start();
    engine.handleChar("1");
    expect(engine.getStats().incorrectKeystrokes).toBe(1);
    engine.handleBackspace();
    expect(engine.getStats().totalKeystrokes).toBe(1);
    engine.dispose();
  });

  it("misses balloons that reach the floor and resets the streak", () => {
    const engine = new GameEngine(settings);
    engine.start();
    typeWord(engine, engine.getBalloons()[0]!.word);
    expect(engine.getStats().streak).toBe(1);

    for (let i = 0; i < 500; i += 1) engine.tick(100);

    expect(engine.getStats().missedWords).toBeGreaterThan(0);
    expect(engine.getStats().streak).toBe(0);
    engine.dispose();
  });

  it("ends a timed game once the duration elapses", () => {
    let ended = false;
    const engine = new GameEngine({ ...settings, duration: 5 }, { onGameOver: () => (ended = true) });
    engine.start();
    for (let i = 0; i < 60; i += 1) engine.tick(100);
    expect(ended).toBe(true);
    expect(engine.getStatus()).toBe("over");
    engine.dispose();
  });

  it("resets back to idle state cleanly", () => {
    const engine = new GameEngine(settings);
    engine.start();
    typeWord(engine, engine.getBalloons()[0]!.word);
    engine.endGame();
    expect(engine.getStatus()).toBe("over");

    engine.reset();
    expect(engine.getStatus()).toBe("idle");
    expect(engine.getBalloons()).toHaveLength(0);
    expect(engine.getStats().score).toBe(0);
    engine.dispose();
  });

  it("matches uppercase keystrokes (e.g. CapsLock) against lowercase words", () => {
    const engine = new GameEngine(settings);
    engine.start();
    const target = engine.getBalloons()[0]!;
    typeWord(engine, target.word.toUpperCase());

    expect(engine.getStats().correctWords).toBe(1);
    engine.dispose();
  });

  it("starts hard difficulty at the difficulty-adjusted level", () => {
    const engine = new GameEngine({ mode: "classic", difficulty: "hard", duration: 60 });
    engine.start();
    expect(engine.getStats().level).toBe(2);
    engine.dispose();
  });
});
