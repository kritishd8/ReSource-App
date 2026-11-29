import express from "express";
import {
    deleteListing,
    suspendUser,
    cancelSuspension,
    createModerator,
    adminCreateDriverValidation,
    createDriver,
    deactivateDriver,
    reactivateDriver,
    approveRecycler,
    getUnassignedListings,
    reRequestPickup,
    getNearbyDrivers,
    assignDriverManually
} from "../controllers/admin.controller.js";

import {
    authenticate,
    adminOnly,
    moderatorOrAdmin
} from "../middleware/auth.middleware.js";

const router = express.Router();

/* Moderator OR Admin */
router.delete(
    "/listings/:listing_id",
    authenticate,
    moderatorOrAdmin,
    deleteListing
);

/* Admin only */
router.put(
    "/users/:user_id/suspend",
    authenticate,
    moderatorOrAdmin,
    suspendUser
);

router.put(
    "/users/:user_id/cancel-suspension",
    authenticate,
    moderatorOrAdmin,
    cancelSuspension
);

router.post(
    "/moderators",
    authenticate,
    adminOnly,
    createModerator
);

router.post(
    "/drivers",
    authenticate,
    moderatorOrAdmin,
    adminCreateDriverValidation,
    createDriver
);

router.put(
    "/driver/deactivate/:driver_id",
    authenticate,
    moderatorOrAdmin,
    deactivateDriver
)

router.put(
    "/driver/reactivate/:driver_id",
    authenticate,
    moderatorOrAdmin,
    reactivateDriver
)

router.put(
    "/recyclers/:recycler_id/approve",
    authenticate,
    moderatorOrAdmin,
    approveRecycler
);

/* Get unassigned listings (where all drivers rejected pickup) */
router.get(
    "/unassigned-listings",
    authenticate,
    moderatorOrAdmin,
    getUnassignedListings
);

/* Re-request pickup for a listing */
router.post(
    "/re-request-pickup/:listingId",
    authenticate,
    moderatorOrAdmin,
    reRequestPickup
);

/* Get nearby available drivers for a listing */
router.get(
    "/nearby-drivers/:listingId",
    authenticate,
    moderatorOrAdmin,
    getNearbyDrivers
);

/* Manually assign a driver to a listing */
router.post(
    "/assign-driver/:listingId",
    authenticate,
    moderatorOrAdmin,
    assignDriverManually
);

export default router;