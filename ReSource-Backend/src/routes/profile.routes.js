import { Router } from "express";
import { authenticate, moderatorOrAdmin } from "../middleware/auth.middleware.js";
import upload from "../middleware/profileUpload.middleware.js";
import {
    getProfile,
    updateProfile,
    uploadProfileImage,
    getProfileById,
    getAllRecyclers,
    getAllUsers,
    getAllModerators,
    getProfileDocuments
} from "../controllers/profile.controller.js";

const router = Router();

// Upload profile image
router.post("/image", authenticate, upload.single("profile_image"), uploadProfileImage);

// Get all recyclers
router.get("/recycler-profiles", authenticate, getAllRecyclers);
router.get("/user-profiles", authenticate, getAllUsers);
router.get("/moderator-profiles", authenticate, getAllModerators);
router.get("/recycler/documents/:userId", authenticate, getProfileDocuments);

// Get current user profile
router.get("/", authenticate, getProfile);

// Get user profile by id
router.get("/:id", getProfileById);

// Update profile info (name, email, phone, address, bio)
router.put("/", authenticate, updateProfile);

export default router;