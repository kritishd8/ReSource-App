import pkg from "../../generated/prisma/index.js";
const { PrismaClient } = pkg;

import crypto from "crypto";
import { sendListingRemovedEmail, sendSuspensionEmail, sendSuspensionLiftedEmail, sendModeratorInvitationEmail, sendRecyclerApprovalEmail } from "../utils/email.util.js";
import bcrypt from "bcrypt";
import { body, validationResult } from "express-validator";

import fs from "fs/promises";
import path from "path";

import { buildDriverQueue } from "../utils/driverQueue.js";
import { assignNextDriver } from "../utils/assignment.js";
import { io, activeOffers } from "../../index.js";
import { sendPush } from "../services/pushService.js";

const prisma = new PrismaClient();

export const adminCreateDriverValidation = [
    body("name").trim().notEmpty(),
    body("phone").trim().notEmpty(),
    body("password")
        .isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
    body("location").trim().notEmpty(),
    body("vehicle_type").isIn(["bike", "cycle", "scooter", "van"]),
];

/* Delete waste listing (moderator/admin) */
export const deleteListing = async (req, res) => {
    try {
        const listing_id = Number(req.params.listing_id);

        const listing = await prisma.wasteListing.findUnique({
            where: { listing_id },
            include: {
                user: {
                    select: { name: true, email: true }
                }
            }
        });

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        // Fetch all images for the listing
        const images = await prisma.wasteListingImage.findMany({
            where: { listing_id },
        });

        // Delete image files from disk
        for (const img of images) {
            try {
                const filePath = path.join(__dirname, "../../", img.image_url);
                await fs.unlink(filePath);
            } catch (err) {
                console.error("Failed to delete file:", img.image_url, err);
            }
        }

        // Delete related DB records
        await prisma.wasteListingImage.deleteMany({ where: { listing_id } });
        await prisma.pickupRequest.deleteMany({ where: { listing_id } });

        // Delete the listing itself
        await prisma.wasteListing.delete({ where: { listing_id } });

        // In-app notification
        await prisma.notification.create({
            data: {
                user_id: listing.user_id,
                title: "Listing removed",
                message: "Your waste listing was removed by moderation for violating platform guidelines.",
            },
        });

        // Send email to listing owner
        await sendListingRemovedEmail(listing.user.email, listing.user.name);

        res.json({ message: "Listing deleted and user notified successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to delete listing",
            error: err.message,
        });
    }
};

/* Suspend user (admin only) */
export const suspendUser = async (req, res) => {
    try {
        const user_id = Number(req.params.user_id);

        if (user_id === req.user.user_id) {
            return res.status(400).json({ message: "Cannot suspend yourself" });
        }

        // Fetch user info
        const user = await prisma.user.findUnique({
            where: { user_id },
            select: { user_id: true, name: true, email: true }
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Suspend user
        await prisma.user.update({
            where: { user_id },
            data: {
                is_suspended: true,
                suspended_at: new Date(),
                suspended_by: req.user.user_id,
                suspension_reason: req.body.suspension_reason,
            }
        });

        // Send suspension email
        await sendSuspensionEmail(user.email, user.name, req.body.suspension_reason);

        res.json({ message: "User suspended and notification email sent" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to suspend user", error: err.message });
    }
};

/* Cancel user suspension (admin only) */
export const cancelSuspension = async (req, res) => {
    try {
        const user_id = Number(req.params.user_id);

        if (user_id === req.user.user_id) {
            return res.status(400).json({ message: "Cannot modify your own suspension status" });
        }

        // Fetch user info
        const user = await prisma.user.findUnique({
            where: { user_id },
            select: { user_id: true, name: true, email: true }
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Lift suspension
        await prisma.user.update({
            where: { user_id },
            data: {
                is_suspended: false,
                suspended_at: null,
                suspended_by: null,
                suspension_reason: null,
            }
        });

        // Send suspension-lift email
        await sendSuspensionLiftedEmail(user.email, user.name);

        res.json({ message: "Suspension lifted and notification email sent" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to lift suspension", error: err.message });
    }
};

/* Create moderator (admin only) */
export const createModerator = async (req, res) => {
    try {
        const { name, email, phone } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        // Prevent duplicate emails
        const existing = await prisma.user.findUnique({
            where: { email }
        });

        if (existing) {
            return res.status(400).json({
                message: "A user with this email already exists"
            });
        }

        // Generate temporary reset token
        const resetToken = crypto.randomBytes(32).toString("hex");
        const resetExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

        // Create moderator
        const moderator = await prisma.user.create({
            data: {
                name,
                email,
                phone: phone || null,
                role: "moderator",

                // Admin-created accounts are trusted
                email_verified: true,

                // Force password setup
                password_hash: "TEMP", // will be replaced after reset
                password_reset_token: resetToken,
                password_reset_expiry: resetExpiry
            }
        });

        /* Send set-password email */
        await sendModeratorInvitationEmail(email, name, resetToken);

        res.status(201).json({
            message: "Moderator created and invitation email sent",
            user_id: moderator.user_id
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to create moderator"
        });
    }
};

/**
 * Admin / Moderator creates a driver account
 */
export const createDriver = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
        return res.status(400).json({ errors: errors.array() });

    try {
        const {
            name,
            phone,
            password,
            location,
            vehicle_type,
            vehicle_name,
            vehicle_number,
            bio,
        } = req.body;

        if (!name || !phone || !password || !location || !vehicle_type) {
            return res.status(400).json({
                message: "Missing required fields"
            });
        }

        // Prevent duplicate phone numbers
        const existing = await prisma.driver.findUnique({
            where: { phone }
        });

        if (existing) {
            return res.status(400).json({
                message: "A driver with this phone number already exists"
            });
        }

        const password_hash = await bcrypt.hash(password, 12);

        const driver = await prisma.driver.create({
            data: {
                name,
                phone,
                password_hash,
                location,
                vehicle_type,
                vehicle_name: vehicle_name || vehicle_type,
                vehicle_number: vehicle_number || null,
                bio: bio || null,
                active: true,
                created_by: req.user?.user_id || null // admin/moderator id
            }
        });

        res.status(201).json({
            message: "Driver account created successfully",
            driver: {
                driver_id: driver.driver_id,
                name: driver.name,
                phone: driver.phone,
                vehicle_type: driver.vehicle_type,
                active: driver.active
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to create driver"
        });
    }
};

/**
 * Deactivate a driver account
 */
export const deactivateDriver = async (req, res) => {
    try {
        const driver_id = Number(req.params.driver_id);

        if (!driver_id) {
            return res.status(400).json({ message: "Driver ID is required" });
        }

        const driver = await prisma.driver.findUnique({
            where: { driver_id }
        });

        if (!driver) {
            return res.status(404).json({ message: "Driver not found" });
        }

        if (!driver.active) {
            return res.status(400).json({ message: "Driver is already deactivated" });
        }

        const updatedDriver = await prisma.driver.update({
            where: { driver_id },
            data: { active: false }
        });

        res.status(200).json({
            message: "Driver deactivated successfully",
            driver: {
                driver_id: updatedDriver.driver_id,
                name: updatedDriver.name,
                phone: updatedDriver.phone,
                active: updatedDriver.active
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to deactivate driver" });
    }
};

/**
 * Reactivate a driver account
 */
export const reactivateDriver = async (req, res) => {
    try {
        const driver_id = Number(req.params.driver_id);

        if (!driver_id) {
            return res.status(400).json({ message: "Driver ID is required" });
        }

        const driver = await prisma.driver.findUnique({
            where: { driver_id }
        });

        if (!driver) {
            return res.status(404).json({ message: "Driver not found" });
        }

        if (driver.active) {
            return res.status(400).json({ message: "Driver is already active" });
        }

        const updatedDriver = await prisma.driver.update({
            where: { driver_id },
            data: { active: true }
        });

        res.status(200).json({
            message: "Driver reactivated successfully",
            driver: {
                driver_id: updatedDriver.driver_id,
                name: updatedDriver.name,
                phone: updatedDriver.phone,
                active: updatedDriver.active
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to reactivate driver" });
    }
};

export const approveRecycler = async (req, res) => {
    try {
        const recycler_id = Number(req.params.recycler_id);

        const recycler = await prisma.recycler.findUnique({
            where: { recycler_id },
            include: {
                user: {
                    select: {
                        user_id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!recycler) {
            return res.status(404).json({ message: "Recycler not found" });
        }

        if (recycler.verified_status) {
            return res.status(400).json({ message: "Recycler already approved" });
        }

        /* ✅ Approve recycler */
        await prisma.recycler.update({
            where: { recycler_id },
            data: { verified_status: true }
        });

        /* ✅ Send approval email (same style as your system) */
        await sendRecyclerApprovalEmail(recycler.user.email, recycler.user.name);

        res.json({
            message: "Recycler approved and confirmation email sent"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to approve recycler" });
    }
};

/**
 * Get listings where all drivers rejected pickup (pickup_status = cancelled)
 */
export const getUnassignedListings = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 12;
        const offset = (page - 1) * limit;

        const searchQuery = req.query.q || "";
        const sortPrice = req.query.sortPrice || "";

        // Build where clause
        const where = {
            status: "pending", // Listing is pending but pickup was cancelled
            pickupRequests: {
                some: {
                    pickup_status: "cancelled"
                }
            }
        };

        // Add search filter
        if (searchQuery) {
            where.title = {
                contains: searchQuery,
                mode: "insensitive"
            };
        }

        // Build order by
        let orderBy = { created_at: "desc" };
        if (sortPrice === "asc") {
            orderBy = { price: "asc" };
        } else if (sortPrice === "desc") {
            orderBy = { price: "desc" };
        }

        // Get listings with related data
        const [listings, totalCount] = await Promise.all([
            prisma.wasteListing.findMany({
                where,
                include: {
                    user: {
                        select: {
                            user_id: true,
                            name: true
                        }
                    },
                    category: true,
                    images: {
                        take: 1,
                        orderBy: { created_at: "asc" }
                    },
                    pickupRequests: {
                        where: { pickup_status: "cancelled" },
                        include: {
                            recycler: {
                                include: {
                                    user: {
                                        select: {
                                            user_id: true,
                                            name: true
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                orderBy,
                skip: offset,
                take: limit
            }),
            prisma.wasteListing.count({ where })
        ]);

        const totalPages = Math.ceil(totalCount / limit);

        res.json({
            listings,
            pagination: {
                page,
                totalPages,
                totalCount,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch unassigned listings" });
    }
};

/**
 * Re-request pickup for a listing that had all drivers reject
 */
export const reRequestPickup = async (req, res) => {
    const listingId = Number(req.params.listingId);

    try {
        // Verify listing exists and has cancelled pickup request
        const listing = await prisma.wasteListing.findUnique({
            where: { listing_id: listingId },
            include: {
                user: true,
                category: true,
                pickupRequests: {
                    where: { pickup_status: "cancelled" },
                    include: {
                        recycler: true
                    }
                }
            }
        });

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        if (listing.status !== "pending") {
            return res.status(400).json({ message: "Listing is not in pending status" });
        }

        if (listing.pickupRequests.length === 0) {
            return res.status(400).json({ message: "No cancelled pickup request found for this listing" });
        }

        const cancelledPickup = listing.pickupRequests[0];

        // Reset the pickup request status
        await prisma.pickupRequest.update({
            where: { pickup_id: cancelledPickup.pickup_id },
            data: { pickup_status: "searching" }
        });

        // Get active drivers
        const drivers = await prisma.driver.findMany({
            where: {
                active: true,
                status: "idle"
            }
        });

        if (drivers.length === 0) {
            return res.status(400).json({ message: "No active drivers available" });
        }

        // Build driver queue using existing logic
        const orderedDrivers = buildDriverQueue(
            drivers,
            listing.pickup_location,
            listing,
        );

        // Create new active offer
        activeOffers.set(cancelledPickup.pickup_id, {
            queue: orderedDrivers,
            currentIndex: 0,
            listing,
            recycler: cancelledPickup.recycler
        });

        // Start assigning drivers
        await assignNextDriver(cancelledPickup.pickup_id);

        // Send push notification to listing owner
        const userPushTokens = await prisma.pushToken.findMany({
            where: {
                user_id: listing.user.user_id,
            }
        });

        const userDeviceTokens = userPushTokens.map(pt => pt.token);

        res.json({
            message: "Pickup re-requested successfully",
            pickup_id: cancelledPickup.pickup_id
        });

        if (userDeviceTokens.length > 0) {
            await sendPush(
                userDeviceTokens,
                "Pickup Re-requested",
                "Admin has re-requested pickup for your waste listing",
                `/listing/${listingId}`
            );
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to re-request pickup" });
    }
};

/**
 * Get nearby available drivers for a listing (sorted by distance)
 */
export const getNearbyDrivers = async (req, res) => {
    const listingId = Number(req.params.listingId);

    try {
        const listing = await prisma.wasteListing.findUnique({
            where: { listing_id: listingId },
            include: { category: true }
        });

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        const drivers = await prisma.driver.findMany({
            where: {
                active: true,
                status: "idle"
            },
            select: {
                driver_id: true,
                name: true,
                phone: true,
                vehicle_type: true,
                vehicle_name: true,
                vehicle_number: true,
                photo: true,
                location: true
            }
        });

        const orderedDrivers = buildDriverQueue(drivers, listing.pickup_location, listing);

        const result = orderedDrivers.map(d => ({
            driver_id: d.driver_id,
            name: d.name,
            phone: d.phone,
            vehicle_type: d.vehicle_type,
            vehicle_name: d.vehicle_name,
            vehicle_number: d.vehicle_number,
            profile_image: d.photo,
            distance: Math.round(d.distance * 10) / 10
        }));

        res.json({ drivers: result });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch nearby drivers" });
    }
};

/**
 * Admin manually assigns a driver to a listing
 */
export const assignDriverManually = async (req, res) => {
    const listingId = Number(req.params.listingId);
    const { driver_id } = req.body;

    if (!driver_id) {
        return res.status(400).json({ message: "Driver ID is required" });
    }

    try {
        const listing = await prisma.wasteListing.findUnique({
            where: { listing_id: listingId },
            include: {
                user: true,
                pickupRequests: {
                    where: { pickup_status: "cancelled" },
                    include: { recycler: { include: { user: true } } }
                }
            }
        });

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        if (listing.status !== "pending") {
            return res.status(400).json({ message: "Listing is not in pending status" });
        }

        if (listing.pickupRequests.length === 0) {
            return res.status(400).json({ message: "No cancelled pickup request found for this listing" });
        }

        const driver = await prisma.driver.findUnique({
            where: { driver_id }
        });

        if (!driver) {
            return res.status(404).json({ message: "Driver not found" });
        }

        if (!driver.active || driver.status !== "idle") {
            return res.status(400).json({ message: "Driver is not available" });
        }

        const cancelledPickup = listing.pickupRequests[0];

        // Directly assign the driver (same logic as acceptPickup)
        await prisma.$transaction(async (tx) => {
            const delivery = await tx.delivery.findUnique({
                where: { pickup_id: cancelledPickup.pickup_id }
            });

            if (!delivery || delivery.driver_id !== null) {
                throw new Error("ALREADY_ASSIGNED");
            }

            await tx.delivery.update({
                where: { pickup_id: cancelledPickup.pickup_id, driver_id: null },
                data: {
                    driver_id,
                    status: "heading_to_pickup"
                }
            });

            await tx.driver.update({
                where: { driver_id },
                data: { status: "busy" }
            });

            await tx.pickupRequest.update({
                where: { pickup_id: cancelledPickup.pickup_id },
                data: { pickup_status: "accepted" }
            });
        });

        // Clean up any active offer for this pickup
        if (activeOffers.has(cancelledPickup.pickup_id)) {
            const activeOffer = activeOffers.get(cancelledPickup.pickup_id);
            if (activeOffer.timer) clearTimeout(activeOffer.timer);
            activeOffers.delete(cancelledPickup.pickup_id);
        }

        // Notify the driver via Socket.IO
        io.to(`driver_${driver_id}`).emit("pickup_assigned", {
            pickup_id: cancelledPickup.pickup_id,
            listing_id: listingId,
            message: "You have been assigned a pickup by admin"
        });

        // Send push notifications
        const delivery = await prisma.delivery.findUnique({
            where: { pickup_id: cancelledPickup.pickup_id }
        });
        const deliveryUrl = `/delivery/${delivery.delivery_id}`;

        const listingOwnerTokens = await prisma.pushToken.findMany({
            where: { user_id: listing.user.user_id }
        });
        const listingOwnerDeviceTokens = listingOwnerTokens.map(t => t.token);

        if (listingOwnerDeviceTokens.length > 0) {
            await sendPush(
                listingOwnerDeviceTokens,
                "Driver Assigned by Admin",
                `Driver ${driver.name} has been assigned to collect your waste listing`,
                deliveryUrl
            );
        }

        const recyclerUserId = cancelledPickup.recycler.user.user_id;
        const recyclerTokens = await prisma.pushToken.findMany({
            where: { user_id: recyclerUserId }
        });
        const recyclerDeviceTokens = recyclerTokens.map(t => t.token);

        if (recyclerDeviceTokens.length > 0) {
            await sendPush(
                recyclerDeviceTokens,
                "Driver Assigned by Admin",
                `Driver ${driver.name} has been assigned for your pickup`,
                deliveryUrl
            );
        }

        res.json({ message: "Driver assigned successfully" });

    } catch (err) {
        if (err.message === "ALREADY_ASSIGNED") {
            return res.status(409).json({ message: "This listing already has a driver assigned" });
        }
        console.error(err);
        res.status(500).json({ message: "Failed to assign driver" });
    }
};
