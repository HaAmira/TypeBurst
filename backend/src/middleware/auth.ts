import type { NextFunction, Request, Response } from "express";

import { clientForToken, publicClient } from "../config/database.js";

interface CachedAuth {
  userId: string;
  userEmail: string;
  expiresAt: number;
}

const AUTH_CACHE_TTL_MS = 60_000;
const authCache = new Map<string, CachedAuth>();

/** Removes a token from the in-memory auth cache (e.g. on logout). */
export function invalidateAuthCache(token: string) {
  authCache.delete(token);
}

function tokenExpiryMs(token: string): number {
  try {
    const payload = token.split(".")[1];
    if (!payload) return 0;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: number;
    };
    return typeof decoded.exp === "number" ? decoded.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

/** Rejects the request unless a valid bearer token is present. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    res.status(401).json({ success: false, message: "Authentication required." });
    return;
  }

  const now = Date.now();
  const cached = authCache.get(token);
  if (cached && cached.expiresAt > now) {
    req.userId = cached.userId;
    req.userEmail = cached.userEmail;
    req.db = clientForToken(token);
    next();
    return;
  }

  try {
    const { data, error } = await publicClient.auth.getUser(token);
    if (error || !data.user) {
      authCache.delete(token);
      res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
      return;
    }

    const jwtExp = tokenExpiryMs(token);
    const expiresAt = jwtExp > 0 ? Math.min(now + AUTH_CACHE_TTL_MS, jwtExp) : now + AUTH_CACHE_TTL_MS;
    if (authCache.size > 1000) authCache.clear();
    if (expiresAt > now) {
      authCache.set(token, {
        userId: data.user.id,
        userEmail: data.user.email ?? "",
        expiresAt,
      });
    }

    req.userId = data.user.id;
    req.userEmail = data.user.email ?? "";
    req.db = clientForToken(token);
    next();
  } catch (error) {
    next(error);
  }
}
