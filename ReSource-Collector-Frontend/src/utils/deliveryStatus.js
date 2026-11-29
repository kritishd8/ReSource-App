export function getMapsRouteButtonLabel(t) {
  return t ? t('dashboard.deliveryStatus.getDirections') : "Get directions";
}

export const DELIVERY_STATUS_STEPS = [
  "heading_to_pickup",
  "picked_up",
  "delivered",
];

export function getDeliveryStatusLabels(t) {
  return {
    heading_to_pickup: t ? t('dashboard.deliveryStatus.headingToPickup') : "Heading to Pickup",
    picked_up: t ? t('dashboard.deliveryStatus.pickedUpHeadingToDelivery') : "Picked Up & Heading to Delivery",
    delivered: t ? t('dashboard.deliveryStatus.delivered') : "Delivered",
  };
}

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

export function getStatusAdvanceButtonLabel(currentStatus, t) {
  const labels = {
    heading_to_pickup: t ? t('dashboard.deliveryStatus.confirmPickup') : "Confirm pickup",
    picked_up: t ? t('dashboard.deliveryStatus.confirmDelivery') : "Confirm delivery",
  };
  return labels[normalizeDeliveryStatus(currentStatus)] ?? (t ? t('dashboard.deliveryStatus.continue') : "Continue");
}

export function getStatusAdvanceSuccessMessage(newStatus, t) {
  const messages = {
    picked_up: t ? t('dashboard.deliveryStatus.pickupConfirmed') : "Pickup confirmed",
    delivered: t ? t('dashboard.deliveryStatus.deliveryComplete') : "Delivery complete",
  };
  return messages[newStatus] ?? (t ? t('dashboard.deliveryStatus.statusUpdated') : "Status updated");
}
