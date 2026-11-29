import { Router } from "express";

import {
    getImpactSummary,
    getImpactByCategory,
    getRecentImpact,
    getImpactLeaderboard,
    getMyLeaderboardRank
} from "../controllers/impact.controller.js";

const router = Router();

// Auth
router.get("/:role/:id/summary", getImpactSummary);
router.get("/:role/:id/categories", getImpactByCategory);
router.get("/:role/:id/recent", getRecentImpact);
router.get("/:role/leaderboard", getImpactLeaderboard);
router.get("/:role/:id/rank", getMyLeaderboardRank);

export default router;