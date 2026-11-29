import express from "express";
import { authenticate, adminOnly } from "../middleware/auth.middleware.js";
import { getCategories, createCategory } from "../controllers/wasteCategory.controller.js";

const router = express.Router();

router.get("/", getCategories);
router.post("/", authenticate, adminOnly, createCategory);

export default router;
