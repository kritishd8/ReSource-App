export const DELIVERY_STATUS_STEPS = [
  "heading_to_pickup",
  "picked_up",
  "delivered",
];

export const DELIVERY_STATUS_LABELS = {
  heading_to_pickup: "Heading to Pickup",
  picked_up: "Picked Up & Heading to Delivery",
  delivered: "Delivered",
};

export function normalizeDeliveryStatus(status) {
  if (status === "assigned") return "heading_to_pickup";
  if (status === "heading_to_recycler") return "picked_up";
  return status;
}

export function getDeliveryStepIndex(status) {
  const index = DELIVERY_STATUS_STEPS.indexOf(
    normalizeDeliveryStatus(status),
  );
  return index === -1 ? 0 : index;
}
