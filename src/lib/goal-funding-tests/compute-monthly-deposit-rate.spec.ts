import { afterEach, describe, expect, it } from "vitest";

import { computeMonthlyDepositRate } from "@/lib/goal-funding";
import { REF_DATE } from "@/lib/goal-funding-tests/fixtures";

describe("computeMonthlyDepositRate", () => {
  it("returns 0 when there are no inflows", () => {
    expect(computeMonthlyDepositRate([], REF_DATE)).toBe(0);
  });

  describe("computes the rate over the correct time window", () => {
    it("divides the inflows by calendar months from the first inflow to the reference", () => {
      // Jan to Jun = 5 calendar months; total = $1500 → $300/month
      const inflows = [
        { date: "2025-01-01", amount: 600 },
        { date: "2025-03-01", amount: 600 },
        { date: "2025-05-01", amount: 300 },
      ];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(300);
    });

    it("uses a minimum window of 1 month when all inflows are in the reference month", () => {
      const inflows = [{ date: "2025-06-01", amount: 900 }];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(900);
    });
  });

  describe("excludes future-dated inflows", () => {
    it("returns 0 when all inflows are after the reference date", () => {
      const inflows = [{ date: "2025-07-01", amount: 900 }];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(0);
    });

    it("excludes future inflows from the total and the window's start", () => {
      // Only the Mar $500 counts: Mar to Jun = 3 months
      const inflows = [
        { date: "2025-03-01", amount: 600 },
        { date: "2025-07-01", amount: 9000 },
      ];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(200);
    });

    it("includes an inflow dated the same local calendar day as referenceDate", () => {
      const inflows = [{ date: "2025-06-01", amount: 300 }];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(300);
    });

    it("excludes an inflow dated the next local calendar day", () => {
      const inflows = [{ date: "2025-06-02", amount: 300 }];
      expect(computeMonthlyDepositRate(inflows, REF_DATE)).toBe(0);
    });
  });

  describe("derives the window from calendar months regardless of local timezone", () => {
    const originalTZ = process.env["TZ"];
    afterEach(() => {
      if (originalTZ === undefined) {
        delete process.env["TZ"];
      } else {
        process.env["TZ"] = originalTZ;
      }
    });

    it("counts the earliest inflow's calendar month in a timezone behind UTC", () => {
      // A Jan 1 inflow must count from January in UTC-7: reading it as an
      // instant would put it on Dec 31, inflating the window by a month and
      // lowering the rate. CI runs in UTC, so the timezone is pinned here.
      process.env["TZ"] = "America/Denver";
      const inflows = [{ date: "2025-01-01", amount: 600 }];
      const referenceDate = new Date(2025, 5, 15); // local June 15
      // Jan → Jun = 5 months; $600 / 5 = $120
      expect(computeMonthlyDepositRate(inflows, referenceDate)).toBe(120);
    });
  });
});
