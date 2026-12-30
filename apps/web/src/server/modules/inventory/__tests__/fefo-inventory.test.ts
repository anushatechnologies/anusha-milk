import { describe, expect, it } from "vitest";
import { planFefoDeductions } from "../inventory.service";
import { computeYieldPercentage } from "../../production/production.service";

describe("Phase 6 FEFO Inventory & Production Yield", () => {
  it("selects earliest-expiring non-expired lots first (FEFO) and skips expired lots", () => {
    const now = new Date("2026-12-28T00:00:00Z");
    const lots = [
      { id: "l-expired", lotNumber: "LOT-OLD", quantityAvailable: 50, expiryDate: new Date("2026-12-27T00:00:00Z") },
      { id: "l-later", lotNumber: "LOT-02", quantityAvailable: 40, expiryDate: new Date("2026-12-31T00:00:00Z") },
      { id: "l-soon", lotNumber: "LOT-01", quantityAvailable: 30, expiryDate: new Date("2026-12-29T00:00:00Z") },
    ];

    const plan = planFefoDeductions(lots, 50, now);
    expect(plan).toEqual([
      { lotId: "l-soon", lotNumber: "LOT-01", deductQty: 30 },
      { lotId: "l-later", lotNumber: "LOT-02", deductQty: 20 },
    ]);
  });

  it("throws INSUFFICIENT_STOCK when non-expired FEFO stock is short", () => {
    const now = new Date("2026-12-28T00:00:00Z");
    const lots = [
      { id: "l1", lotNumber: "LOT-01", quantityAvailable: 10, expiryDate: new Date("2026-12-29T00:00:00Z") },
    ];

    expect(() => planFefoDeductions(lots, 25, now)).toThrow(/Insufficient non-expired FEFO stock/);
  });

  it("computes production yield percentage accurately", () => {
    expect(computeYieldPercentage(100, 96.5)).toBe(96.5);
    expect(computeYieldPercentage(0, 10)).toBe(0);
  });
});
