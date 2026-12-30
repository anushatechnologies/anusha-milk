import { describe, expect, it } from "vitest";
import {
  calculateMilkRate,
  validateCenterDoubleCountingRule,
} from "../procurement.service";

describe("Phase 5 Procurement Business Rules", () => {
  it("calculates cow and buffalo milk rates accurately from FAT and SNF", () => {
    const cowRate = calculateMilkRate("COW", 4.3, 8.6);
    const buffaloRate = calculateMilkRate("BUFFALO", 6.8, 9.1);

    expect(cowRate).toBeCloseTo(36.72, 2);
    expect(buffaloRate).toBeCloseTo(56.0, 2);
    expect(buffaloRate).toBeGreaterThan(cowRate);
  });

  it("prevents double counting between center aggregate and farmer-level collections", () => {
    expect(() =>
      validateCenterDoubleCountingRule({
        sourceType: "CENTER_AGGREGATE",
        existingAggregateCount: 0,
        existingFarmerViaCenterCount: 3,
      })
    ).toThrow(/Farmer-level collections already exist/);

    expect(() =>
      validateCenterDoubleCountingRule({
        sourceType: "FARMER_VIA_CENTER",
        existingAggregateCount: 1,
        existingFarmerViaCenterCount: 0,
      })
    ).toThrow(/center aggregate collection already exists/);

    expect(() =>
      validateCenterDoubleCountingRule({
        sourceType: "FARMER_VIA_CENTER",
        existingAggregateCount: 0,
        existingFarmerViaCenterCount: 5,
      })
    ).not.toThrow();
  });
});
