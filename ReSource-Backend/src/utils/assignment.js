import { prisma } from "../../index.js";
import { io, activeOffers } from "../../index.js";
import { sendPush } from "../services/pushService.js";

const OFFER_TIMEOUT = 30000;

export async function assignNextDriver(pickupId) {
    if (!Number.isInteger(pickupId)) {
        console.error("assignNextDriver received invalid pickupId:", pickupId);
        return;
    }

    const offer = activeOffers.get(pickupId);
    if (!offer) return;

    // If no drivers left
    if (offer.currentIndex >= offer.queue.length) {
        await prisma.pickupRequest.update({
            where: { pickup_id: pickupId },
            data: { pickup_status: "cancelled" }
        });

        activeOffers.delete(pickupId);
        return;
    }

    const driver = offer.queue[offer.currentIndex];

    io.to(`driver_${driver.driver_id}`).emit("pickup_offer", {
        pickup_id: pickupId,
        listing_id: offer.listing.listing_id,
        pickup_location: offer.listing.pickup_location,
        price: offer.listing.price,
        recycler_name: offer.recycler.org_name,
        quantity: offer.listing.quantity,
        unit: offer.listing.unit,
        title: offer.listing.title,
        category_name: offer.listing.category.category_name,
    });

    offer.timer = setTimeout(async () => {
        // Auto-reject and move to next driver
        offer.currentIndex += 1;

        // Notify current driver that the offer expired
        io.to(`driver_${driver.driver_id}`).emit("pickup_offer_expired", {
            pickup_id: pickupId,
            message: "Offer expired due to timeout"
        });

        // Assign to next driver
        await assignNextDriver(pickupId);
    }, OFFER_TIMEOUT);
}
