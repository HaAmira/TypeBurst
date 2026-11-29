import { apiRequest } from "./api";
import type { GameResult } from "@/lib/game/types";

export interface GameRow {
  id: string;
  user_id: string;
  game_mode: string;
  difficulty: string;
  duration: number;
  score: number;
  wpm: number;
  accuracy: number;
  correct_words: number;
  missed_words: number;
  incorrect_keystrokes: number;
  best_streak: number;
  created_at: string;
}

export interface Statistics {
  games: number;
  avgScore: number;
  avgWpm: number;
  avgAccuracy: number;
  bestScore: number;
  bestWpm: number;
  history: GameRow[];
}

export async function saveGameResult(result: GameResult): Promise<GameRow> {
  return apiRequest<GameRow>("/games", { method: "POST", body: result });
}

export async function fetchGameHistory(limit = 25): Promise<GameRow[]> {
  return apiRequest<GameRow[]>(`/games?limit=${limit}`);
}

export async function fetchStatistics(): Promise<Statistics> {
  return apiRequest<Statistics>("/statistics");
}
