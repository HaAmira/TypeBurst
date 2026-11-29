import { apiRequest, setSession, type StoredSession } from "./api";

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
  if (payload.session) setSession(payload.session);
  return payload;
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const payload = await apiRequest<AuthPayload>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  setSession(payload.session);
  return payload.user;
}

export async function logout() {
  try {
    await apiRequest<null>("/auth/logout", { method: "POST" });
  } finally {
    setSession(null);
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  return apiRequest<AuthUser | null>("/auth/me");
}

export async function fetchProfileSummary(): Promise<ProfileSummary | null> {
  return apiRequest<ProfileSummary | null>("/profile");
}

export async function fetchGoogleAuthUrl(): Promise<string> {
  const payload = await apiRequest<{ url: string }>("/auth/google", { auth: false });
  return payload.url;
}
