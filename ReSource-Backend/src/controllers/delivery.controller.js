import prismaPkg from "../../generated/prisma/index.js";
import { buildPricingBreakdown } from "../utils/pricing.js";
const { PrismaClient } = prismaPkg;
const prisma = new PrismaClient();

export const getDelivery = async (req, res) => {
    const deliveryId = Number(req.params.deliveryId);
    const userId = req.user.user_id;
    const userRole = req.user.role;

    try {
        const delivery = await prisma.delivery.findUnique({
            where: { delivery_id: deliveryId },
            include: {
                driver: {
                    select: {
                        driver_id: true,
                        name: true,
                        phone: true,
                        photo: true,
                        location: true,
                        vehicle_type: true,
                        vehicle_name: true,
                        vehicle_number: true,
                    }
                },
                pickup: {
                    include: {
                        recycler: {
                            select: {
                                org_name: true,
                                user_id: true,
                                contact_email: true,
                                contact_phone: true,
                                user: {
                                    select: {
                                        address: true,
                                        profile_image: true,
                                    }
                                }
                            },
                        },
                        listing: {
                            include: {
                                category: true,
                                images: true,
                                user: {
                                    select: {
                                        user_id: true,
                                        address: true,
                                        name: true,
                                        phone: true,
                                        profile_image: true,
                                        role: true,
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (!delivery) {
            return res.status(404).json({ message: "Delivery not found" });
        }

        const listingOwnerId = delivery.pickup.listing.user_id;
        const recyclerUserId = delivery.pickup.recycler.user_id;
        const driverUserId = delivery.driver_id; // placeholder for future

        const isAuthorized =
            userId === listingOwnerId ||
            userId === recyclerUserId ||
            userRole === "driver" ||
            userRole === "moderator" ||
            userRole === "admin";

        if (!isAuthorized) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        const pricing = buildPricingBreakdown({
            listingPrice: delivery.pickup.listing.price,
            deliveryCharge: delivery.pickup.listing.delivery_charge ?? 0,
            distanceKm: 0,
        });

        res.json({ delivery, pricing });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch delivery" });
    }
};
