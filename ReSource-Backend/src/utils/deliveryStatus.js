/**
 * Maps legacy delivery status values to the simplified 3-step flow.
 */
export function normalizeDeliveryStatus(status) {
  if (status === "assigned") return "heading_to_pickup";
  if (status === "heading_to_recycler") return "picked_up";
  return status;
}

/**
 * One-time repair for DB rows still storing removed enum labels.
 * Safe to run on every startup (no-op when nothing to fix).
 */
export async function repairLegacyDeliveryStatuses(prisma) {
  try {
    const assigned = await prisma.$executeRaw`
      UPDATE "Delivery"
      SET status = CAST('heading_to_pickup' AS "DeliveryStatus")
      WHERE status::text = 'assigned'
    `;
    const toRecycler = await prisma.$executeRaw`
      UPDATE "Delivery"
      SET status = CAST('picked_up' AS "DeliveryStatus")
      WHERE status::text = 'heading_to_recycler'
    `;
    const fixed = Number(assigned) + Number(toRecycler);
    if (fixed > 0) {
      console.log(`Repaired ${fixed} legacy delivery status row(s).`);
    }

    // Driver assigned but pickup still searching/cancelled — fix inconsistent rows
    const pickupSync = await prisma.$executeRaw`
      UPDATE "PickupRequest" pr
      SET pickup_status = CAST('accepted' AS "PickupStatus")
      FROM "Delivery" d
      WHERE d.pickup_id = pr.pickup_id
        AND d.driver_id IS NOT NULL
        AND d.status::text != 'cancelled'
        AND pr.pickup_status::text IN ('searching', 'cancelled')
    `;
    if (Number(pickupSync) > 0) {
      console.log(`Synced ${pickupSync} pickup request(s) to accepted (driver already assigned).`);
    }
  } catch (err) {
    console.warn("Legacy delivery status repair skipped:", err.message);
  }
}
