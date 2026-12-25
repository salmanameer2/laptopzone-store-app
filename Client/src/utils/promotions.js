/**
 * Mirrors the backend's promotion window rules (computeSaleState in
 * Server/utils/serializers.js) for client-side tooling such as the admin
 * product form, so editors can see whether a promotion is live, scheduled,
 * or expired before saving — instead of discovering on the storefront that a
 * sale never appeared because its date window made it inactive.
 *
 * The backend remains the single source of truth for the public API; this
 * helper only drives admin UI feedback.
 */
export function computePromotionState({
  salePrice,
  retailPrice,
  saleStartDate,
  saleEndDate,
  now = Date.now(),
}) {
  const price = Number(salePrice);
  const retail = Number(retailPrice);
  const rawStart = saleStartDate ? new Date(saleStartDate).getTime() : null;
  const rawEnd = saleEndDate ? new Date(saleEndDate).getTime() : null;
  const startTime =
    rawStart !== null && Number.isFinite(rawStart) ? rawStart : null;
  const endTime = rawEnd !== null && Number.isFinite(rawEnd) ? rawEnd : null;

  const hasPrice = String(salePrice ?? "").trim() !== "";
  const priceValid =
    hasPrice &&
    Number.isFinite(price) &&
    price > 0 &&
    Number.isFinite(retail) &&
    retail > 0 &&
    price < retail;

  let state = "none";
  if (hasPrice && !priceValid) {
    state = "invalid";
  } else if (priceValid) {
    if (startTime !== null && now < startTime) {
      state = "scheduled";
    } else if (endTime !== null && now > endTime) {
      state = "expired";
    } else {
      state = "active";
    }
  }

  const discountPercent =
    state === "active" && retail > 0
      ? Math.round(((retail - price) / retail) * 100)
      : 0;

  return { state, price, retail, discountPercent, startTime, endTime };
}
