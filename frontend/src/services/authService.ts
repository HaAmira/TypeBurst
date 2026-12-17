import { apiRequest, setSession, type StoredSession } from "./api";
import { clearCache, getCached, setCached } from "./cache";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
}

export interface ProfileSummary {
  id: string;
  username: string;
  email: string;
  gamesPlayed: number;
  bestScore: number;
  bestWpm: number;
  bestAccuracy: number;
  bestStreak: number;
}

interface AuthPayload {
  user: AuthUser;
  session: StoredSession | null;
}

export async function register(email: string, password: string, username: string) {
  const payload = await apiRequest<AuthPayload>("/auth/register", {
    method: "POST",
    body: { email, password, username },
    auth: false,
  });
  if (payload.session) {
    clearCache();
    setSession(payload.session);
  }
  return payload;
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const payload = await apiRequest<AuthPayload>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  clearCache();
  setSession(payload.session);
  return payload.user;
}

export async function logout() {
  try {
    await apiRequest<null>("/auth/logout", { method: "POST" });
  } finally {
    setSession(null);
    clearCache();
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  return apiRequest<AuthUser | null>("/auth/me");
}

export function getCachedProfileSummary(): ProfileSummary | undefined {
  return getCached<ProfileSummary>("profile");
}

export async function fetchProfileSummary(): Promise<ProfileSummary | null> {
  const data = await apiRequest<ProfileSummary | null>("/profile");
  if (data) setCached("profile", data);
  return data;
}

export async function fetchGoogleAuthUrl(): Promise<string> {
  const payload = await apiRequest<{ url: string }>("/auth/google", { auth: false });
  return payload.url;
}
