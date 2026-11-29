import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";

import {
    getDelivery
} from "../controllers/delivery.controller.js";

const router = Router();

router.get("/:deliveryId", authenticate, getDelivery);

export default router;
