import { Router } from "express";
import { authenticate, authenticateDriver } from "../middleware/auth.middleware.js";
import { requestPickup, rejectPickup, acceptPickup } from "../controllers/pickup.controller.js";

const router = Router();

// Recycler requests pickup for a listing
router.post(
    "/request/:listingId",
    authenticate,
    requestPickup
);

router.post(
    "/accept/:pickupId",
    authenticateDriver,
    acceptPickup
)

router.post(
    "/reject/:pickupId",
    authenticateDriver,
    rejectPickup
);

export default router;