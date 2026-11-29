import { Router } from "express";
import { register, login, registerValidation, loginValidation, verifyEmail, resendVerificationEmail, logout, getMe, changePassword, changePasswordValidation, forgotPassword, resetPassword } from "../controllers/auth.controller.js";
import {authenticate, blockSuspended} from "../middleware/auth.middleware.js";

const router = Router();

router.post("/register", registerValidation, register);
router.post("/login", loginValidation, login);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.post("/logout", logout);
router.put(
    "/change-password",
    authenticate,
    changePasswordValidation,
    changePassword
);

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.get("/me", authenticate, blockSuspended, getMe);

router.get("/clear-cookie", authenticate, (req, res) => {
    // Clear old cookies (without partitioned)
    res.clearCookie("user_token", {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        secure: process.env.NODE_ENV === "production"
    });
    
    // Clear new cookies (with partitioned)
    res.clearCookie("user_token", {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        secure: process.env.NODE_ENV === "production",
        partitioned: process.env.NODE_ENV === "production"
    });
    
    res.json({ message: "Cookie cleared" });
});

export default router;