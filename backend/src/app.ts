import cors from "cors";
import express from "express";
import morgan from "morgan";

import { env } from "./config/env.js";
import { asyncHandler, errorHandler, notFound } from "./middleware/errorHandler.js";
import { requireAuth } from "./middleware/auth.js";
import { profile } from "./controllers/authController.js";
import { getStatistics } from "./controllers/gameController.js";
import authRoutes from "./routes/authRoutes.js";
import gameRoutes from "./routes/gameRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientOrigins.length === 1 ? env.clientOrigins[0] : env.clientOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(morgan("dev"));

  app.get("/api/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" } });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/games", gameRoutes);
  app.use("/api/leaderboard", leaderboardRoutes);
  app.get("/api/profile", requireAuth, asyncHandler(profile));
  app.get("/api/statistics", requireAuth, asyncHandler(getStatistics));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
