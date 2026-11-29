const BASE_DELIVERY_CHARGE = 40;
const RATE_PER_KG = 8;
const MIN_DELIVERY_CHARGE = 50;

function roundCurrency(value) {
  return Number(value.toFixed(2));
}

function normalizeWeightToKg(quantity, unit) {
  const amount = Number(quantity || 0);
  const normalizedUnit = String(unit || "")
    .trim()
    .toLowerCase();

  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }

  if (["g", "gram", "grams"].includes(normalizedUnit)) {
    return amount / 1000;
  }

  if (["mg", "milligram", "milligrams"].includes(normalizedUnit)) {
    return amount / 1000000;
  }

  if (["ton", "tons", "tonne", "tonnes"].includes(normalizedUnit)) {
    return amount * 1000;
  }

  if (["lb", "lbs", "pound", "pounds"].includes(normalizedUnit)) {
    return amount * 0.453592;
  }

  return amount;
}

export function calculateDeliveryPricing({ quantity, unit }) {
  const weightKg = roundCurrency(normalizeWeightToKg(quantity, unit));

  const deliveryCharge = roundCurrency(
    Math.max(MIN_DELIVERY_CHARGE, BASE_DELIVERY_CHARGE + weightKg * RATE_PER_KG),
  );

  return {
    subtotal: 0,
    deliveryCharge,
    total: deliveryCharge,
    distanceKm: 0,
    weightKg,
    isAvailable: weightKg > 0,
  };
}

export function buildPricingBreakdown({
  listingPrice,
  deliveryCharge,
  distanceKm = 0,
  weightKg = 0,
}) {
  const subtotal = roundCurrency(Number(listingPrice || 0));
  const charge = roundCurrency(Number(deliveryCharge || 0));

  return {
    subtotal,
    deliveryCharge: charge,
    total: roundCurrency(subtotal + charge),
    distanceKm: roundCurrency(Number(distanceKm || 0)),
    weightKg: roundCurrency(Number(weightKg || 0)),
  };
}
