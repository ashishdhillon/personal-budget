import { describe, expect, it } from "vitest";

import {
  computeCurrentAllocation,
  pickHoldingSnapshot,
} from "@/lib/reconciliation/current-allocation";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

const stocks = makeInvestmentAccount({ id: "stocks", targetPercent: 60 });
const bonds = makeInvestmentAccount({ id: "bonds", targetPercent: 40 });

function allocationOf(holdingBalances: Record<string, number>) {
  return computeCurrentAllocation([stocks, bonds], {
    holdingBalances,
    month: "2026-10",
  });
}

describe("computeCurrentAllocation", () => {
  it("is undefined without a snapshot", () => {
    expect(computeCurrentAllocation([stocks], undefined)).toBeUndefined();
  });

  it("gives each holding its share of the total balance", () => {
    expect(
      allocationOf({ bonds: 3000, stocks: 7000 })?.shares["stocks"],
    ).toEqual({
      deviation: 10,
      percent: 70,
    });
  });

  it("gives a holding below its target a negative deviation", () => {
    expect(
      allocationOf({ bonds: 3000, stocks: 7000 })?.shares["bonds"]?.deviation,
    ).toBe(-10);
  });

  it("says which month the balances were saved for", () => {
    expect(allocationOf({ stocks: 100 })?.month).toBe("2026-10");
  });

  it("rounds a share to a tenth of a percent", () => {
    expect(
      allocationOf({ bonds: 1000, stocks: 2000 })?.shares["stocks"]?.percent,
    ).toBe(66.7);
  });

  it("takes the deviation from the rounded share", () => {
    expect(
      allocationOf({ bonds: 1000, stocks: 2000 })?.shares["stocks"]?.deviation,
    ).toBe(6.7);
  });

  it("leaves a holding deleted since out of the total", () => {
    expect(
      allocationOf({ deleted: 5000, stocks: 2500, bonds: 2500 })?.shares[
        "stocks"
      ]?.percent,
    ).toBe(50);
  });

  it("gives no share to a holding with no balance that month", () => {
    expect(allocationOf({ stocks: 2500 })?.shares["bonds"]).toBeUndefined();
  });

  it("counts a zero balance as a share of nothing", () => {
    expect(allocationOf({ bonds: 0, stocks: 2500 })?.shares["bonds"]).toEqual({
      deviation: -40,
      percent: 0,
    });
  });

  it("is undefined when today's holdings held nothing that month", () => {
    expect(allocationOf({ deleted: 5000, stocks: 0 })).toBeUndefined();
  });
});

describe("computeCurrentAllocation — completeness", () => {
  it("is complete when every holding had a balance", () => {
    expect(allocationOf({ bonds: 1, stocks: 1 })?.complete).toBe(true);
  });

  it("is incomplete when a holding had no balance", () => {
    expect(allocationOf({ stocks: 1 })?.complete).toBe(false);
  });

  it("is on target when the share equals the target", () => {
    expect(
      allocationOf({ bonds: 4000, stocks: 6000 })?.shares["stocks"]?.deviation,
    ).toBe(0);
  });
});

describe("pickHoldingSnapshot", () => {
  const month = (m: string, holdingBalances: Record<string, number>) => ({
    holdingBalances,
    month: m,
  });

  it("takes the latest month with every holding's balance", () => {
    expect(
      pickHoldingSnapshot(
        [
          month("2026-10", { bonds: 1, stocks: 1 }),
          month("2026-09", { bonds: 1, stocks: 1 }),
        ],
        [stocks, bonds],
      )?.month,
    ).toBe("2026-10");
  });

  it("passes over a later month saved with only some balances", () => {
    expect(
      pickHoldingSnapshot(
        [
          month("2026-09", { bonds: 1, stocks: 1 }),
          month("2026-10", { stocks: 1 }),
        ],
        [stocks, bonds],
      )?.month,
    ).toBe("2026-09");
  });

  it("falls back to the latest month with any of today's holdings", () => {
    expect(
      pickHoldingSnapshot(
        [month("2026-09", { stocks: 1 }), month("2026-10", { bonds: 1 })],
        [stocks, bonds],
      )?.month,
    ).toBe("2026-10");
  });

  it("passes over a month holding only deleted holdings", () => {
    expect(
      pickHoldingSnapshot(
        [month("2026-09", { stocks: 1 }), month("2026-10", { deleted: 1 })],
        [stocks, bonds],
      )?.month,
    ).toBe("2026-09");
  });

  it("passes over a month whose balances total nothing", () => {
    expect(
      pickHoldingSnapshot(
        [
          month("2026-09", { bonds: 1, stocks: 1 }),
          month("2026-10", { bonds: 0, stocks: 0 }),
        ],
        [stocks, bonds],
      )?.month,
    ).toBe("2026-09");
  });

  it("is undefined when no month held today's holdings", () => {
    expect(
      pickHoldingSnapshot([month("2026-10", { deleted: 1 })], [stocks]),
    ).toBeUndefined();
  });
});
