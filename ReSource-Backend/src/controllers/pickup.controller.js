import prismaPkg from "../../generated/prisma/index.js";

const { PrismaClient } = prismaPkg;
const prisma = new PrismaClient();

import { io } from "../../index.js";

import { parseLocation, haversine } from "../utils/location.js";
import {
    buildPricingBreakdown,
    calculateDeliveryPricing,
} from "../utils/pricing.js";

import { buildDriverQueue } from "../utils/driverQueue.js";
import { assignNextDriver } from "../utils/assignment.js";
import { activeOffers } from "../../index.js";
import { sendPush } from "../services/pushService.js";

/**
 * REQUEST PICKUP (Recycler books listing)
 */
export const requestPickup = async (req, res) => {
    const listingId = Number(req.params.listingId);
    const userId = req.user.user_id;

    try {
        // Ensure user is recycler
        const recycler = await prisma.recycler.findUnique({
            where: { user_id: userId }
        });

        if (!recycler) {
            return res.status(403).json({ message: "Only recyclers can request pickup" });
        }

        const result = await prisma.$transaction(async (tx) => {
            const listing = await tx.wasteListing.findUnique({
                where: { listing_id: listingId }
            });

            if (!listing) throw new Error("LISTING_NOT_FOUND");
            if (listing.status !== "active") throw new Error("LISTING_NOT_AVAILABLE");

            const pricing = calculateDeliveryPricing({
                quantity: listing.quantity,
                unit: listing.unit,
            });

            await tx.wasteListing.update({
                where: { listing_id: listingId },
                data: {
                    status: "pending",
                    buyer_id: userId,
                    delivery_charge: listing.delivery_charge ?? pricing.deliveryCharge,
                    delivery_distance_km: 0,
                }
            });

            const pickup = await tx.pickupRequest.create({
                data: {
                    listing_id: listingId,
                    recycler_id: recycler.recycler_id
                }
            });

            await tx.delivery.create({
                data: {
                    pickup_id: pickup.pickup_id,
                    driver_id: null
                }
            });

            await tx.transaction.create({
                data: {
                    pickup_id: pickup.pickup_id,
                    price: listing.price,
                    delivery_charge: listing.delivery_charge ?? pricing.deliveryCharge,
                    total_amount: Number(listing.price || 0) + Number(listing.delivery_charge ?? pricing.deliveryCharge),
                    payment_status: "pending"
                }
            });

            return {
                pickup,
                pricing: buildPricingBreakdown({
                    listingPrice: listing.price,
                    deliveryCharge: listing.delivery_charge ?? pricing.deliveryCharge,
                    distanceKm: 0,
                    weightKg: pricing.weightKg,
                }),
            };
        });

        const listing = await prisma.wasteListing.findUnique({
            where: { listing_id: listingId },
            include: {
                category: true,
                user: true
            }
        });

        const userPushTokens = await prisma.pushToken.findMany({
            where: {
                user_id: listing.user.user_id,
            }
        });

        const userDeviceTokens = userPushTokens.map(pt => pt.token);

        const pickupLoc = parseLocation(listing.pickup_location);

        const drivers = await prisma.driver.findMany({
            where: {
                active: true,
                status: "idle"
            }
        });

        let radiusKm = 3;
        const nearbyDrivers = drivers
            .map(driver => {
                const driverLoc = parseLocation(driver.location);
                const distance = haversine(driverLoc.lat, driverLoc.lng, pickupLoc.lat, pickupLoc.lng);
                return { driver, distance };
            })
            .filter(d => d.distance <= radiusKm)
            .sort((a, b) => a.distance - b.distance);

        console.log("Nearby drivers:", nearbyDrivers.map(d => d.driver.name));

        const orderedDrivers = buildDriverQueue(drivers, listing.pickup_location, listing);

        const pickupId = result.pickup.pickup_id;

        activeOffers.set(pickupId, {
            queue: orderedDrivers,
            currentIndex: 0,
            listing,
            recycler
        });

        await assignNextDriver(pickupId);

        if (userDeviceTokens.length > 0) {
            await sendPush(
                userDeviceTokens,
                "Pickup Requested",
                "A recycler has requested pickup for your waste listing",
                `/listing/${listingId}`
            );
        } else {
            console.log("no device tokens found.");
        }

        res.status(201).json({
            message: "Pickup requested successfully",
            pickup_id: result.pickup.pickup_id,
            pricing: result.pricing,
        });

    } catch (err) {
        console.error(err);

        if (err.message === "LISTING_NOT_FOUND") {
            return res.status(404).json({ message: "Listing not found" });
        }

        if (err.message === "LISTING_NOT_AVAILABLE") {
            return res.status(409).json({ message: "Listing already booked" });
        }

        res.status(500).json({ message: "Failed to request pickup" });
    }
};

export const rejectPickup = async (req, res) => {
    const pickupId = Number(req.params.pickupId);

    if (!Number.isInteger(pickupId)) {
        return res.status(400).json({ message: "Invalid pickup id" });
    }

    const offer = activeOffers.get(pickupId);
    if (!offer) {
        return res.status(404).json({ message: "Offer not found" });
    }

    clearTimeout(offer.timer);
    offer.currentIndex += 1;

    await assignNextDriver(pickupId);

    res.json({ message: "Rejected. Searching next driver." });
};

export const acceptPickup = async (req, res) => {
    const pickupId = Number(req.params.pickupId);
    const driverId = req.driver.driver_id;

    if (!Number.isInteger(pickupId)) {
        return res.status(400).json({ message: "Invalid pickup id" });
    }

    try {
        await prisma.$transaction(async (tx) => {
            const delivery = await tx.delivery.findUnique({
                where: { pickup_id: pickupId }
            });

            if (!delivery || delivery.driver_id !== null) {
                throw new Error("ALREADY_ACCEPTED");
            }

            await tx.delivery.update({
                where: { pickup_id: pickupId, driver_id: null },
                data: {
                    driver_id: driverId,
                    status: "heading_to_pickup"
                }
            });

            await tx.driver.update({
                where: { driver_id: driverId },
                data: { status: "busy" }
            });

            await tx.pickupRequest.update({
                where: { pickup_id: pickupId },
                data: { pickup_status: "accepted" }
            });
        });

        const activeOffer = activeOffers.get(pickupId);
        if (activeOffer?.timer) {
            clearTimeout(activeOffer.timer);
        }
        activeOffers.delete(pickupId);

        const delivery = await prisma.delivery.findUnique({
            where: { pickup_id: pickupId },
            include: {
                pickup: {
                    include: {
                        listing: {
                            include: {
                                user: true
                            }
                        },
                        recycler: {
                            include: {
                                user: true
                            }
                        }
                    }
                }
            }
        });

        const deliveryId = delivery.delivery_id;

        const listingOwnerId = delivery.pickup.listing.user.user_id;
        const recyclerUserId = delivery.pickup.recycler.user.user_id;

        const ownerTokens = await prisma.pushToken.findMany({
            where: { user_id: listingOwnerId }
        });

        const recyclerTokens = await prisma.pushToken.findMany({
            where: { user_id: recyclerUserId }
        });

        const ownerDeviceTokens = ownerTokens.map(t => t.token);
        const recyclerDeviceTokens = recyclerTokens.map(t => t.token);

        const redirectUrl = `/delivery/${deliveryId}`;

        if (ownerDeviceTokens.length > 0) {
            await sendPush(
                ownerDeviceTokens,
                "Collector Found",
                "A driver has been assigned to collect your waste listing",
                redirectUrl
            );
        }

        if (recyclerDeviceTokens.length > 0) {
            await sendPush(
                recyclerDeviceTokens,
                "Driver Assigned",
                "A driver has been assigned for your pickup order",
                redirectUrl
            );
        }

        res.json({ message: "Pickup accepted" });

    } catch (err) {
        if (err.message === "ALREADY_ACCEPTED") {
            return res.status(409).json({ message: "Already taken" });
        }

        res.status(500).json({ message: "Failed to accept pickup" });
    }
};
