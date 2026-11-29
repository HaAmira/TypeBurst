import { Router } from "express";

import { createGame, getGames, getStatistics } from "../controllers/gameController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = Router();

router.post("/", requireAuth, asyncHandler(createGame));
router.get("/", requireAuth, asyncHandler(getGames));
router.get("/statistics", requireAuth, asyncHandler(getStatistics));

export default router;
