import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  balances,
  resultOf,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";

describe("calculateReconciliation — investment", () => {
  it("sums the ledgers' investment targets for the month", () => {
    expect(resultOf().grossInvestmentTarget).toBe(200);
  });

  it("measures the margin against the ledgers' month-start investment portions", () => {
    expect(
      resultOf({ holdingBalances: { ...balances, stocks: 350 } })
        .investmentMargin,
    ).toBe(150);
  });

  it("excludes this month's contributions from the margin", () => {
    expect(
      resultOf({
        alreadyInvestedThisMonth: 150,
        holdingBalances: { ...balances, stocks: 350 },
      }).investmentMargin,
    ).toBe(0);
  });

  it("recommends the full target when there is no margin", () => {
    expect(resultOf().recommendedInvestment).toBe(200);
  });

  it("offsets a buy by a positive margin under the balanced posture", () => {
    expect(
      resultOf({ holdingBalances: { ...balances, stocks: 250 } })
        .recommendedInvestment,
    ).toBe(150);
  });

  it("ignores the margin under the aggressive posture", () => {
    expect(
      resultOf({
        holdingBalances: { ...balances, stocks: 250 },
        posture: Posture.Aggressive,
      }).recommendedInvestment,
    ).toBe(200);
  });

  it("subtracts contributions already made this month", () => {
    expect(
      resultOf({
        alreadyInvestedThisMonth: 120,
        holdingBalances: { ...balances, stocks: 320 },
      }).recommendedInvestment,
    ).toBe(80);
  });

  it("recommends a sell when the ledgers' investment portions shrank", () => {
    expect(
      resultOf({
        holdingBalances: { bonds: 150, stocks: 300 },
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 300,
            ledgerId: "ledger",
            monthlyInvestmentTarget: -150,
          },
        ],
      }).recommendedInvestment,
    ).toBe(-150);
  });

  it("does not deepen a sell by contributions already made this month", () => {
    expect(
      resultOf({
        alreadyInvestedThisMonth: 50,
        holdingBalances: { bonds: 150, stocks: 350 },
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 300,
            ledgerId: "ledger",
            monthlyInvestmentTarget: -150,
          },
        ],
      }).recommendedInvestment,
    ).toBe(-150);
  });

  it("splits a buy across holdings toward their target percentages", () => {
    // Stocks sit at 2/3 against a 60% target, so bonds take the whole buy.
    expect(resultOf().holdingAllocations).toEqual([
      { accountId: "stocks", allocatedAmount: 0 },
      { accountId: "bonds", allocatedAmount: 200 },
    ]);
  });

  it("allocates nothing across holdings for a sell", () => {
    expect(
      resultOf({
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 100,
            ledgerId: "ledger",
            monthlyInvestmentTarget: -200,
          },
        ],
      }).holdingAllocations,
    ).toEqual([]);
  });
});
