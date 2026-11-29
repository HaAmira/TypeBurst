import { apiRequest } from "./api";

export interface LeaderboardEntry {
  id: string;
  username: string;
  score: number;
  wpm: number;
  accuracy: number;
  created_at: string;
}

export async function fetchLeaderboard(
  scope: "global" | "weekly",
  limit = 20,
): Promise<LeaderboardEntry[]> {
  return apiRequest<LeaderboardEntry[]>(`/leaderboard?scope=${scope}&limit=${limit}`, {
    auth: false,
  });
}
