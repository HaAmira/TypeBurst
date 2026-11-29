import { apiRequest } from "./api";
import { getCached, setCached } from "./cache";

export interface LeaderboardEntry {
  id: string;
  username: string;
  score: number;
  wpm: number;
  accuracy: number;
  created_at: string;
}

export function getCachedLeaderboard(
  scope: "global" | "weekly",
  limit = 20,
): LeaderboardEntry[] | undefined {
  return getCached<LeaderboardEntry[]>(`leaderboard:${scope}:${limit}`);
}

export async function fetchLeaderboard(
  scope: "global" | "weekly",
  limit = 20,
): Promise<LeaderboardEntry[]> {
  const data = await apiRequest<LeaderboardEntry[]>(
    `/leaderboard?scope=${scope}&limit=${limit}`,
    { auth: false },
  );
  return setCached(`leaderboard:${scope}:${limit}`, data);
}
