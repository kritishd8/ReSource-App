import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { uploadListingImages } from "../middleware/listingUpload.midleware.js";

import {
    createListing,
    getMyListings,
    getListingById,
    getListingsByUserId,
    getAllListings,
    filterListings,
    updateListing,
    deleteListing,
    getBoughtListings,
    getBoughtListingsByUser
} from "../controllers/listing.controller.js";

const router = Router();

router.post(
    "/",
    authenticate,
    uploadListingImages.array("images", 5),
    createListing
);

router.get("/me", authenticate, getMyListings);
router.get("/all", authenticate, getAllListings);
router.get("/user/:userId", authenticate, getListingsByUserId);
router.get("/filter", authenticate, filterListings);
router.get("/bought", authenticate, getBoughtListings);
router.get("/bought/:userId", authenticate, getBoughtListingsByUser);
router.get("/:id", getListingById);
router.put("/:id", authenticate, uploadListingImages.array("images", 5), updateListing);
router.delete("/:id", authenticate, deleteListing);

export default router;
