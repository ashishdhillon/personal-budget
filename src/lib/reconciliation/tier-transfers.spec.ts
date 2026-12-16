import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { calculateTierTransfers } from "@/lib/reconciliation/tier-transfers";

describe("calculateTierTransfers — short-term deficit", () => {
  it("draws from long-term when reserve is at target and long-term has surplus", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 5000,
        reserve: 8000,
        shortTerm: 2000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 4000, reserve: 8000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 1000,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.ShortTerm,
      },
    ]);
  });

  it("draws from long-term when reserve cannot cover the short-term deficit", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 5000,
        reserve: 500,
        shortTerm: 1000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 4000, reserve: 500, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 2000,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.ShortTerm,
      },
    ]);
  });

  it("draws the full deficit from long-term even when it exceeds the long-term surplus", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 5000,
        reserve: 800,
        shortTerm: 1000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 4200, reserve: 800, shortTerm: 3000 },
    });
    expect(transfers).toHaveLength(1);
    expect(transfers[0]).toMatchObject({
      amount: 2000,
      from: ReconciliationAccountTier.LongTerm,
      to: ReconciliationAccountTier.ShortTerm,
    });
  });
});

describe("calculateTierTransfers — short-term surplus", () => {
  it("recommends moving surplus from short-term to reserve when reserve is underfunded", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 4000,
        reserve: 6000,
        shortTerm: 5000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 2000, reserve: 8000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 2000,
        from: ReconciliationAccountTier.ShortTerm,
        to: ReconciliationAccountTier.Reserve,
      },
    ]);
  });

  it("moves short-term surplus to long-term when reserve is already at target", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 4000,
        reserve: 8000,
        shortTerm: 5000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 6000, reserve: 8000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 2000,
        from: ReconciliationAccountTier.ShortTerm,
        to: ReconciliationAccountTier.LongTerm,
      },
    ]);
  });
});

describe("calculateTierTransfers — reserve deficit with short-term at target", () => {
  it("recommends moving from long-term to reserve", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 7000,
        reserve: 5000,
        shortTerm: 3000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 5000, reserve: 7000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 2000,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.Reserve,
      },
    ]);
  });
});

describe("calculateTierTransfers — reserve surplus with short-term at target", () => {
  it("recommends moving surplus from reserve to long-term", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 3000,
        reserve: 10000,
        shortTerm: 3000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 6000, reserve: 7000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([
      {
        amount: 3000,
        from: ReconciliationAccountTier.Reserve,
        to: ReconciliationAccountTier.LongTerm,
      },
    ]);
  });
});

describe("calculateTierTransfers — all at target", () => {
  it("returns an empty list when all tiers are at their targets", () => {
    const transfers = calculateTierTransfers({
      currentBalances: {
        longTerm: 5000,
        reserve: 8000,
        shortTerm: 3000,
      },
      recommendedInvestment: 0,
      targets: { longTerm: 5000, reserve: 8000, shortTerm: 3000 },
    });
    expect(transfers).toEqual([]);
  });
});

describe("calculateTierTransfers — limited by the cash there is", () => {
  const { LongTerm, Reserve, ShortTerm } = ReconciliationAccountTier;

  it("moves nothing out of an empty long-term tier", () => {
    expect(
      calculateTierTransfers({
        currentBalances: { longTerm: 0, reserve: 0, shortTerm: 1000 },
        recommendedInvestment: 0,
        targets: { longTerm: 0, reserve: 4010, shortTerm: 2000 },
      }),
    ).toEqual([]);
  });

  it("funds short-term first, then what it can of reserve", () => {
    expect(
      calculateTierTransfers({
        currentBalances: { longTerm: 1500, reserve: 0, shortTerm: 1000 },
        recommendedInvestment: 0,
        targets: { longTerm: 0, reserve: 4000, shortTerm: 2000 },
      }),
    ).toEqual([
      { amount: 1000, from: LongTerm, to: ShortTerm },
      { amount: 500, from: LongTerm, to: Reserve },
    ]);
  });

  it("sends a reserve surplus straight to short-term", () => {
    expect(
      calculateTierTransfers({
        currentBalances: { longTerm: 0, reserve: 3000, shortTerm: 500 },
        recommendedInvestment: 0,
        targets: { longTerm: 500, reserve: 2000, shortTerm: 1000 },
      }),
    ).toEqual([
      { amount: 500, from: Reserve, to: ShortTerm },
      { amount: 500, from: Reserve, to: LongTerm },
    ]);
  });

  it.each([
    ["keeps back what a buy uses", 600, 400],
    ["includes what a sale brings in", -600, 1600],
    ["has nothing to give when a buy takes it all", 1500, undefined],
  ])("long-term %s", (_name, recommendedInvestment, expected) => {
    const transfers = calculateTierTransfers({
      currentBalances: { longTerm: 1000, reserve: 0, shortTerm: 0 },
      recommendedInvestment,
      targets: { longTerm: 0, reserve: 0, shortTerm: 5000 },
    });
    expect(transfers[0]?.amount).toBe(expected);
  });

  it("takes nothing from an overdrawn tier", () => {
    expect(
      calculateTierTransfers({
        currentBalances: { longTerm: -200, reserve: 0, shortTerm: 0 },
        recommendedInvestment: 0,
        targets: { longTerm: 0, reserve: 0, shortTerm: 500 },
      }),
    ).toEqual([]);
  });
});
