import type { SupabaseClient } from "@supabase/supabase-js";

import { clientForToken, publicClient } from "../config/database.js";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
}

export async function registerUser(email: string, password: string, username: string) {
  const { data, error } = await publicClient.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });
  if (error) throw new Error(error.message);
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error("An account with this email already exists.");
  }

  const userId = data.user?.id ?? "";
  const resolvedUsername = data.session
    ? await usernameFor(clientForToken(data.session.access_token), userId, username)
    : username;

  return {
    user: {
      id: userId,
      email: data.user?.email ?? email,
      username: resolvedUsername,
    },
    session: data.session
      ? {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_at: data.session.expires_at,
        }
      : null,
  };
}

export async function refreshUserSession(refreshToken: string) {
  const { data, error } = await publicClient.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session || !data.user) {
    throw new Error(error?.message ?? "Unable to refresh session.");
  }

  const username = await usernameFor(
    clientForToken(data.session.access_token),
    data.user.id,
    data.user.email ?? "",
  );

  return {
    user: { id: data.user.id, email: data.user.email ?? "", username },
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
    },
  };
}

export async function googleAuthUrl(redirectTo: string) {
  const { data, error } = await publicClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) {
    throw new Error(error?.message ?? "Unable to start Google sign-in.");
  }
  return { url: data.url };
}

export async function loginUser(email: string, password: string) {
  const { data, error } = await publicClient.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error("An account with this email already exists.");
  }

  const username = await usernameFor(
    clientForToken(data.session.access_token),
    data.user.id,
    data.user.email ?? "",
  );

  return {
    user: { id: data.user.id, email: data.user.email ?? email, username },
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
    },
  };
}

export async function usernameFor(db: SupabaseClient, userId: string, fallback: string) {
  const { data } = await db.from("profiles").select("username").eq("id", userId).maybeSingle();
  return data?.username ?? fallback.split("@")[0] ?? "player";
}

const PROFILE_CACHE_TTL_MS = 20_000;
const profileCache = new Map<string, { expiresAt: number; data: Awaited<ReturnType<typeof loadProfileSummary>> }>();

export function invalidateProfileCache(userId: string) {
  profileCache.delete(userId);
}

async function loadProfileSummary(db: SupabaseClient, userId: string, email: string) {
  const [{ data: profile, error: profileError }, { data: games, error: gamesError }] =
    await Promise.all([
      db.from("profiles").select("id, username").eq("id", userId).maybeSingle(),
      db.from("games").select("score, wpm, accuracy, best_streak").eq("user_id", userId),
    ]);

  if (profileError || gamesError) throw new Error("Unable to load your profile.");

  const rows = games ?? [];
  const max = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((best, row) => Math.max(best, Number(pick(row)) || 0), 0);

  return {
    id: profile?.id ?? userId,
    username: profile?.username ?? email.split("@")[0] ?? "player",
    email,
    gamesPlayed: rows.length,
    bestScore: max((row) => row.score),
    bestWpm: max((row) => Number(row.wpm)),
    bestAccuracy: max((row) => Number(row.accuracy)),
    bestStreak: max((row) => row.best_streak),
  };
}

export async function profileSummary(db: SupabaseClient, userId: string, email: string) {
  const cached = profileCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const data = await loadProfileSummary(db, userId, email);
  if (profileCache.size > 500) profileCache.clear();
  profileCache.set(userId, { expiresAt: Date.now() + PROFILE_CACHE_TTL_MS, data });
  return data;
}
