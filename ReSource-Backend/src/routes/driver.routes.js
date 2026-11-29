import { Router } from "express";
import { authenticateDriver } from "../middleware/auth.middleware.js";
import upload from "../middleware/profileUpload.middleware.js";

import {
    registerDriver,
    loginDriver,
    logoutDriver,
    getDriver,
    updateDriver,
    uploadDriverPhoto,
    deactivateDriver,
    reactivateDriver,
    getAllAssigned,
    getAllCompleted,
    updateDeliveryStatus,
    getDeliveryById,
    getDriverById,
    getAllDrivers,
    driverForgotPassword,
    driverResetPassword,
    changeDriverPassword,
    driverChangePasswordValidation,
    driverForgotPasswordValidation,
    driverResetPasswordValidation,
    getDriverImpactStats,
    getWeeklyEarnings,
} from "../controllers/driver.controller.js";

const router = Router();

// Auth
router.post("/register", registerDriver);
router.post("/login", loginDriver);
router.post("/logout", logoutDriver);

// Driver profile
router.get("/me", authenticateDriver, getDriver);
router.put("/me", authenticateDriver, updateDriver);
router.put(
    "/me/change-password",
    authenticateDriver,
    driverChangePasswordValidation,
    changeDriverPassword
);

router.get("/impact-stats/:id", getDriverImpactStats);
router.get("/earnings/weekly", authenticateDriver, getWeeklyEarnings);

router.post("/forgot-password", driverForgotPasswordValidation, driverForgotPassword);
router.post("/reset-password", driverResetPasswordValidation, driverResetPassword);

router.delete("/me", authenticateDriver, deactivateDriver);
router.put("/me/reactivate", authenticateDriver, reactivateDriver);
router.post("/profile/photo", authenticateDriver, upload.single("profile_image"), uploadDriverPhoto);

// Deliveries
router.get("/deliveries/:deliveryId", authenticateDriver, getDeliveryById);
router.get("/deliveries/assigned/:driverId", authenticateDriver, getAllAssigned);
router.get("/deliveries/completed/:driverId", authenticateDriver, getAllCompleted);
router.put("/deliveries/:deliveryId/status", authenticateDriver, updateDeliveryStatus);

router.get("/all", getAllDrivers);
router.get("/:id", getDriverById);

export default router;
