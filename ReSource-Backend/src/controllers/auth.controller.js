import pkg from "../../generated/prisma/index.js";
const { PrismaClient } = pkg;

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendVerificationEmail, sendPasswordResetEmail } from "../utils/email.util.js";
import { body, validationResult } from "express-validator";

const prisma = new PrismaClient();

// JWT generator
const generateToken = (user) => {
    return jwt.sign(
        { user_id: user.user_id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
    );
};



export const registerValidation = [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Invalid email format"),
    body("password")
        .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
        .matches(/[A-Z]/).withMessage("Password must contain an uppercase letter")
        .matches(/[a-z]/).withMessage("Password must contain a lowercase letter")
        .matches(/[0-9]/).withMessage("Password must contain a number")
        .matches(/[\W_]/).withMessage("Password must contain a special character"),
    body("role").optional().isIn(["user", "recycler", "moderator", "admin"])
];

export const loginValidation = [
    body("email").isEmail().withMessage("Invalid email format"),
    body("password").notEmpty().withMessage("Password is required")
];

export const changePasswordValidation = [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword")
        .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
        .matches(/[A-Z]/).withMessage("Password must contain an uppercase letter")
        .matches(/[a-z]/).withMessage("Password must contain a lowercase letter")
        .matches(/[0-9]/).withMessage("Password must contain a number")
        .matches(/[\W_]/).withMessage("Password must contain a special character"),
];

export const register = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
        return res.status(400).json({ errors: errors.array() });

    try {
        const { name, email, password, phone, address, role } = req.body;

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing)
            return res.status(400).json({ message: "Email already exists" });

        const password_hash = await bcrypt.hash(password, 12);

        const emailToken = crypto.randomBytes(32).toString("hex");
        const emailTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password_hash,
                phone,
                address,
                role,
                email_verified: false,
                email_verification_token: emailToken,
                email_verification_expiry: emailTokenExpiry
            }
        });

        const token = generateToken(user);

        await sendVerificationEmail(email, emailToken);

        res.cookie("user_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 30 * 24 * 60 * 60 * 1000,
            partitioned: process.env.NODE_ENV === "production"
        });

        res.status(201).json({
            message: "Registration successful. Please verify your email."
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Registration failed" });
    }
};

export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;
        if (!token)
            return res.redirect(`${process.env.FRONTEND_URL}/login?verified=invalid`);

        const user = await prisma.user.findFirst({
            where: {
                email_verification_token: token,
                email_verification_expiry: { gt: new Date() }
            }
        });

        if (!user)
            return res.redirect(`${process.env.FRONTEND_URL}/login?verified=expired`);

        await prisma.user.update({
            where: { user_id: user.user_id },
            data: {
                email_verified: true,
                email_verification_token: null,
                email_verification_expiry: null
            }
        });

        // New: redirect based on role
        const redirectUrl = `${process.env.FRONTEND_URL}/dashboard?verified=true`;

        return res.redirect(redirectUrl);

    } catch (err) {
        console.error(err);
        return res.redirect(`${process.env.FRONTEND_URL}/login?verified=error`);
    }
};


export const resendVerificationEmail = async (req, res) => {
    try {
        const email = req.body?.email?.trim();

        if (!email)
            return res.status(400).json({ message: "Email is required" });

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user)
            return res.status(404).json({ message: "User not found" });

        if (user.email_verified)
            return res.status(400).json({ message: "Email is already verified" });

        const emailToken = crypto.randomBytes(32).toString("hex");
        const emailTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await prisma.user.update({
            where: { user_id: user.user_id },
            data: {
                email_verification_token: emailToken,
                email_verification_expiry: emailTokenExpiry
            }
        });

        await sendVerificationEmail(email, emailToken);

        res.json({
            message: "Verification email resent successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to resend verification email" });
    }
};


export const login = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
        return res.status(400).json({ errors: errors.array() });

    try {
        const { email, password, remember } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user)
            return res.status(401).json({
                message: "The email you entered does not exist in our records."
            });

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match)
            return res.status(401).json({ message: "Invalid credentials" });

        if (user.is_suspended)
            return res.status(401).json({ message: `Your account has been suspended for ${user.suspension_reason}. Please contact our support team if this was a mistake.` });

        const token = generateToken(user);

        res.cookie("user_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",

            // 👇 key change
            maxAge: remember
                ? 30 * 24 * 60 * 60 * 1000 // 30 days
                : 24 * 60 * 60 * 1000,    // 1 day
            partitioned: process.env.NODE_ENV === "production"
        });

        res.json({
            message: "Login successful",
            user: {
                id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Login failed" });
    }
};

export const logout = (req, res) => {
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

    res.json({ message: "Logged out successfully" });
};

export const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { user_id: req.user.user_id },
            select: {
                user_id: true,
                name: true,
                email: true,
                bio: true,
                role: true,
                phone: true,
                address: true,
                email_verified: true,
                profile_image: true,
                created_at: true,
                is_suspended: true,
                suspended_by: true,
                suspended_at: true,
                suspension_reason: true,
                recyclerProfile: {
                    select: {
                        recycler_id: true,
                        org_name: true,
                        accepted_categories: true,
                        established_date: true,
                        website: true,
                        contact_email: true,
                        contact_phone: true,
                        verified_status: true,
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Attach category names if recycler
        if (
            user.role === "recycler" &&
            user.recyclerProfile?.accepted_categories
        ) {
            const categoryIds = user.recyclerProfile.accepted_categories
                .split(",")
                .map(id => Number(id.trim()))
                .filter(Boolean);

            const categories = await prisma.wasteCategory.findMany({
                where: { category_id: { in: categoryIds } },
                select: {
                    category_id: true,
                    category_name: true,
                },
            });

            user.recyclerProfile.accepted_categories = categories;
        }

        res.json({ user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch user" });
    }
};

export const changePassword = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
        return res.status(400).json({ errors: errors.array() });

    try {
        const { currentPassword, newPassword } = req.body;

        const user = await prisma.user.findUnique({
            where: { user_id: req.user.user_id }
        });

        if (!user)
            return res.status(404).json({ message: "User not found" });

        const match = await bcrypt.compare(currentPassword, user.password_hash);
        if (!match)
            return res.status(401).json({ message: "Current password is incorrect" });

        const newHash = await bcrypt.hash(newPassword, 12);

        await prisma.user.update({
            where: { user_id: user.user_id },
            data: { password_hash: newHash }
        });

        res.json({ message: "Password changed successfully" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to change password" });
    }
};

export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email)
            return res.status(400).json({ message: "Email is required" });

        const user = await prisma.user.findUnique({ where: { email } });

        // Security: always return same response
        if (!user)
            return res.json({
                message: "If the email exists, a reset link has been sent"
            });

        const resetToken = crypto.randomBytes(32).toString("hex");
        const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        await prisma.user.update({
            where: { user_id: user.user_id },
            data: {
                password_reset_token: resetToken,
                password_reset_expiry: resetExpiry
            }
        });

        await sendPasswordResetEmail(email, resetToken);

        res.json({
            message: "If the email exists, a reset link has been sent"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to process request" });
    }
};


export const resetPassword = async (req, res) => {
    try {
        const { token } = req.query;
        const { newPassword } = req.body;

        if (!token || !newPassword)
            return res.status(400).json({ message: "Invalid request" });

        const user = await prisma.user.findFirst({
            where: {
                password_reset_token: token,
                password_reset_expiry: { gt: new Date() }
            }
        });

        if (!user)
            return res.status(400).json({ message: "Reset link is invalid or expired" });

        const newHash = await bcrypt.hash(newPassword, 12);

        await prisma.user.update({
            where: { user_id: user.user_id },
            data: {
                password_hash: newHash,
                password_reset_token: null,
                password_reset_expiry: null
            }
        });

        res.json({ message: "Password reset successful" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to reset password" });
    }
};
