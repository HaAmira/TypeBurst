import type { Request, Response } from "express";
import { z } from "zod";

import { insertGame, leaderboard, listGames, statisticsFor } from "../services/gameService.js";

const gameSchema = z.object({
  mode: z.enum(["classic", "timeattack", "endless"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  duration: z.number().min(0).max(86_400),
  score: z.number().int().min(0).max(1_000_000),
  wpm: z.number().min(0).max(9999),
  accuracy: z.number().min(0).max(100),
  correctWords: z.number().int().min(0).max(100_000),
  missedWords: z.number().int().min(0).max(100_000),
  incorrectKeystrokes: z.number().int().min(0).max(1_000_000),
  bestStreak: z.number().int().min(0).max(100_000),
  playedSeconds: z.number().min(0).max(86_400),
});

function parseLimit(raw: unknown, fallback: number): number {
  const parsed = Math.floor(Number(raw));
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, 100);
}

export async function createGame(req: Request, res: Response) {
  const parsed = gameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "Invalid game result." });
    return;
  }
  const data = await insertGame(req.db!, req.userId!, parsed.data);
  res.status(201).json({ success: true, data });
}

export async function getGames(req: Request, res: Response) {
  const limit = parseLimit(req.query.limit, 25);
  const data = await listGames(req.db!, req.userId!, limit);
  res.json({ success: true, data });
}

export async function getStatistics(req: Request, res: Response) {
  const data = await statisticsFor(req.db!, req.userId!);
  res.json({ success: true, data });
}

export async function getLeaderboard(req: Request, res: Response) {
  const scope = req.query.scope === "weekly" ? "weekly" : "global";
  const limit = parseLimit(req.query.limit, 20);
  const data = await leaderboard(scope, limit);
  res.json({ success: true, data });
}
