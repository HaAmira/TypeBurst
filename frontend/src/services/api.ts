/**
 * Centralised fetch wrapper for the TypeBurst Express API.
 * Every network call in the app goes through here — the browser never
 * talks to the database directly.
 */
const BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

const TOKEN_KEY = "typeburst.session";

export interface StoredSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
}

export function getSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function setSession(session: StoredSession | null) {
  if (typeof window === "undefined") return;
  if (session) window.localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(TOKEN_KEY);
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface RefreshPayload {
  session: StoredSession;
}

let refreshPromise: Promise<StoredSession | null> | null = null;

async function refreshSession(): Promise<StoredSession | null> {
  if (refreshPromise) return refreshPromise;
  const current = getSession();
  if (!current?.refresh_token) return null;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: current.refresh_token }),
      });
      if (!response.ok) {
        setSession(null);
        return null;
      }
      const payload = (await response.json()) as ApiEnvelope<RefreshPayload>;
      if (!payload.success || !payload.data?.session) {
        setSession(null);
        return null;
      }
      setSession(payload.data.session);
      return payload.data.session;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function isExpiringSoon(session: StoredSession): boolean {
  if (!session.expires_at) return false;
  return session.expires_at * 1000 - Date.now() < 30_000;
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
  retried = false,
): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (auth) {
    let session = getSession();
    if (session && isExpiringSoon(session) && session.refresh_token) {
      session = (await refreshSession()) ?? session;
    }
    if (session?.access_token) headers["Authorization"] = `Bearer ${session.access_token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the TypeBurst API. Is the backend running?");
  }

  if (response.status === 401 && auth) {
    if (!retried && getSession()?.refresh_token) {
      const refreshed = await refreshSession();
      if (refreshed?.access_token) {
        return apiRequest<T>(path, options, true);
      }
    }
    setSession(null);
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message ?? "Request failed.");
  }
  return payload.data as T;
}
