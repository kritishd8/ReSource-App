import { Router } from "express";

import {
    registerPushToken
} from "../controllers/pushNotification.controller.js";
import { authenticateAny } from "../middleware/auth.middleware.js";

const router = Router();

router.post(
    "/register",
    authenticateAny,
    registerPushToken
);

export default router;