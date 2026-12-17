import type { SupabaseClient } from "@supabase/supabase-js";

import { publicClient } from "../config/database.js";
import { invalidateProfileCache } from "./authService.js";

export interface GameInput {
  mode: string;
  difficulty: string;
  duration: number;
  score: number;
  wpm: number;
  accuracy: number;
  correctWords: number;
  missedWords: number;
  incorrectKeystrokes: number;
  bestStreak: number;
  playedSeconds: number;
}

export async function insertGame(db: SupabaseClient, userId: string, input: GameInput) {
  const { data, error } = await db
    .from("games")
    .insert({
      user_id: userId,
      game_mode: input.mode,
      difficulty: input.difficulty,
      duration: Math.round(input.playedSeconds ?? input.duration),
      score: input.score,
      wpm: input.wpm,
      accuracy: input.accuracy,
      correct_words: input.correctWords,
      missed_words: input.missedWords,
      incorrect_keystrokes: input.incorrectKeystrokes,
      best_streak: input.bestStreak,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  leaderboardCache.clear();
  statisticsCache.delete(userId);
  invalidateProfileCache(userId);
  return data;
}

export async function listGames(db: SupabaseClient, userId: string, limit: number) {
  const { data, error } = await db
    .from("games")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data ?? [];
}

const STATS_CACHE_TTL_MS = 20_000;
const statisticsCache = new Map<
  string,
  { expiresAt: number; data: Awaited<ReturnType<typeof loadStatisticsFor>> }
>();

async function loadStatisticsFor(db: SupabaseClient, userId: string) {
  const { data, error } = await db
    .from("games")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const games = rows.length;
  const sum = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((total, row) => total + (Number(pick(row)) || 0), 0);
  const max = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((best, row) => Math.max(best, Number(pick(row)) || 0), 0);

  return {
    games,
    avgScore: games ? sum((row) => row.score) / games : 0,
    avgWpm: games ? sum((row) => row.wpm) / games : 0,
    avgAccuracy: games ? sum((row) => row.accuracy) / games : 0,
    bestScore: max((row) => row.score),
    bestWpm: max((row) => row.wpm),
    history: rows.slice(0, 50),
  };
}

export async function statisticsFor(db: SupabaseClient, userId: string) {
  const cached = statisticsCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const data = await loadStatisticsFor(db, userId);
  if (statisticsCache.size > 500) statisticsCache.clear();
  statisticsCache.set(userId, { expiresAt: Date.now() + STATS_CACHE_TTL_MS, data });
  return data;
}

interface LeaderboardEntry {
  id: string;
  username: string;
  score: number;
  wpm: number;
  accuracy: number;
  created_at: string;
}

const LEADERBOARD_TTL_MS = 20_000;
const leaderboardCache = new Map<string, { expiresAt: number; entries: LeaderboardEntry[] }>();

export async function leaderboard(scope: "global" | "weekly", limit: number) {
  const cacheKey = `${scope}:${limit}`;
  const cached = leaderboardCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.entries;
  }

  const pageSize = Math.min(Math.max(limit * 5, 100), 250);
  const maxPages = 4;
  const since =
    scope === "weekly" ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() : null;

  const seenUsers = new Set<string>();
  const entries: LeaderboardEntry[] = [];

  for (let page = 0; page < maxPages && entries.length < limit; page += 1) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    let query = publicClient
      .from("games")
      .select("id, user_id, score, wpm, accuracy, created_at, profiles(username)")
      .order("score", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (since) {
      query = query.gte("created_at", since);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as Record<string, unknown>[];
    for (const row of rows) {
      const userId = row.user_id as string | undefined;
      if (userId) {
        if (seenUsers.has(userId)) continue;
        seenUsers.add(userId);
      }

      const profile = row.profiles as { username?: string } | { username?: string }[] | null;
      const username = Array.isArray(profile) ? profile[0]?.username : profile?.username;
      entries.push({
        id: row.id as string,
        username: username ?? "Anonymous",
        score: row.score as number,
        wpm: row.wpm as number,
        accuracy: row.accuracy as number,
        created_at: row.created_at as string,
      });

      if (entries.length >= limit) break;
    }

    if (rows.length < pageSize) break;
  }

  leaderboardCache.set(cacheKey, { expiresAt: Date.now() + LEADERBOARD_TTL_MS, entries });
  return entries;
}
