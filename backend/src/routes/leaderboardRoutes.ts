import { Router } from "express";

import { getLeaderboard } from "../controllers/gameController.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = Router();

// Public: anyone can read the leaderboard (usernames and scores only).
router.get("/", asyncHandler(getLeaderboard));

export default router;
