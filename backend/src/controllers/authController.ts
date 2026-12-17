import type { Request, Response } from "express";
import { z } from "zod";

import { publicClient } from "../config/database.js";
import { env } from "../config/env.js";
import { invalidateAuthCache } from "../middleware/auth.js";
import {
  googleAuthUrl,
  loginUser,
  profileSummary,
  refreshUserSession,
  registerUser,
  usernameFor,
} from "../services/authService.js";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(72),
  username: z
    .string()
    .regex(/^[A-Za-z0-9_]{3,20}$/, "Username must be 3-20 letters, numbers, or underscores."),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(72),
});

const refreshSchema = z.object({
  refresh_token: z.string().min(1),
});

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    res.status(400).json({ success: false, message: firstIssue ?? "Invalid registration details." });
    return;
  }
  const { email, password, username } = parsed.data;
  try {
    const data = await registerUser(email, password, username);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Registration failed.",
    });
  }
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "Invalid email or password." });
    return;
  }
  try {
    const data = await loginUser(parsed.data.email, parsed.data.password);
    res.json({ success: true, data });
  } catch {
    res.status(401).json({ success: false, message: "Invalid email or password." });
  }
}

export async function refresh(req: Request, res: Response) {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "Refresh token is required." });
    return;
  }
  try {
    const data = await refreshUserSession(parsed.data.refresh_token);
    res.json({ success: true, data });
  } catch {
    res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
  }
}

export async function googleAuth(req: Request, res: Response) {
  const requestOrigin = typeof req.headers.origin === "string"
    ? req.headers.origin.replace(/\/+$/, "")
    : "";
  const origin = env.clientOrigins.includes(requestOrigin) ? requestOrigin : env.clientUrl;
  const redirectTo = `${origin}/auth/callback`;
  const data = await googleAuthUrl(redirectTo);
  res.json({ success: true, data });
}

export async function logout(req: Request, res: Response) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) invalidateAuthCache(token);
  res.json({ success: true, data: null });
}

export async function me(req: Request, res: Response) {
  const db = req.db ?? publicClient;
  const username = await usernameFor(db, req.userId!, req.userEmail ?? "");
  res.json({
    success: true,
    data: { id: req.userId, email: req.userEmail, username },
  });
}

export async function profile(req: Request, res: Response) {
  const data = await profileSummary(req.db!, req.userId!, req.userEmail ?? "");
  res.json({ success: true, data });
}
