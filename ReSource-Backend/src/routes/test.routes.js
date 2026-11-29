import express from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

// User only route
router.get("/user-only", authenticate, authorizeRoles("user"), (req, res) => {
    res.json({ message: "User-only route accessed!" });
});

// ADMIN/MODERATOR-only route
router.get("/admin-only", authenticate, authorizeRoles("admin", "moderator"), (req, res) => {
    res.json({ message: "Admin/Moderator-only route accessed!" });
});

export default router;