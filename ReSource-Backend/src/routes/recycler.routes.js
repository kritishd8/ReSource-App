import express from "express";
import recyclerUpload from "../middleware/recyclerUpload.middleware.js";
import {
    createRecyclerProfile,
    getMyRecyclerProfile,
    updateMyRecyclerProfile,
} from "../controllers/recycler.controller.js";

import {
    authenticate,
    authorizeRoles,
    requireVerifiedEmail,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.post(
    "/onboarding",
    authenticate,
    authorizeRoles("recycler"),
    recyclerUpload.array("documents", 5),
    createRecyclerProfile
);

router.get(
    "/me",
    authenticate,
    authorizeRoles("recycler"),
    getMyRecyclerProfile
);

router.put(
    "/profile",
    authenticate,
    authorizeRoles("recycler"),
    updateMyRecyclerProfile
);

export default router;