import { describe, expect, it } from "vitest";
import { computePromotionState } from "./promotions";

const NOW = new Date("2026-06-15T12:00:00.000Z").getTime();

describe("computePromotionState", () => {
  it("reports an active promotion without a date window", () => {
    const result = computePromotionState({
      salePrice: 200000,
      retailPrice: 250000,
      saleStartDate: "",
      saleEndDate: "",
      now: NOW,
    });
    expect(result.state).toBe("active");
    expect(result.price).toBe(200000);
    expect(result.discountPercent).toBe(20);
  });

  it("reports an active promotion inside the date window", () => {
    const result = computePromotionState({
      salePrice: 200000,
      retailPrice: 250000,
      saleStartDate: "2026-06-01T00:00:00.000Z",
      saleEndDate: "2026-06-30T23:59:59.000Z",
      now: NOW,
    });
    expect(result.state).toBe("active");
    expect(result.discountPercent).toBe(20);
  });

  it("reports a scheduled promotion when the start date is in the future", () => {
    const result = computePromotionState({
      salePrice: 200000,
      retailPrice: 250000,
      saleStartDate: "2026-07-01T00:00:00.000Z",
      saleEndDate: "2026-07-31T00:00:00.000Z",
      now: NOW,
    });
    expect(result.state).toBe("scheduled");
    expect(result.discountPercent).toBe(0);
  });

  it("reports an expired promotion when the end date has passed", () => {
    const result = computePromotionState({
      salePrice: 200000,
      retailPrice: 250000,
      saleStartDate: "2026-01-01T00:00:00.000Z",
      saleEndDate: "2026-01-31T00:00:00.000Z",
      now: NOW,
    });
    expect(result.state).toBe("expired");
    expect(result.discountPercent).toBe(0);
  });

  it("reports an invalid price that is not below retail", () => {
    const result = computePromotionState({
      salePrice: 300000,
      retailPrice: 250000,
      now: NOW,
    });
    expect(result.state).toBe("invalid");
    expect(result.discountPercent).toBe(0);
  });

  it("reports none when no sale price is entered", () => {
    const result = computePromotionState({
      salePrice: "",
      retailPrice: 250000,
      now: NOW,
    });
    expect(result.state).toBe("none");
  });
});
