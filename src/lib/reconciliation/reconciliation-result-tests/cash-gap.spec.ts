import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  checking,
  moneyMarket,
  resultOf,
  savings,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";
import type { ReconciliationInputs } from "@/lib/reconciliation/reconciliation-types";

const { LongTerm, Reserve, ShortTerm } = ReconciliationAccountTier;

const noLedgers: Partial<ReconciliationInputs> = {
  expenseAmounts: {},
  expenses: [],
  holdingBalances: {},
  holdings: [],
  ledgers: [],
};

function withCash(
  shortTerm: number,
  reserve: number,
  longTerm: number,
): Partial<ReconciliationInputs> {
  return {
    ...noLedgers,
    accountBalances: { checking: shortTerm, mm: longTerm, savings: reserve },
    accounts: [
      { ...checking, targetFloat: 2000 },
      { ...savings, targetFloat: 4010 },
      moneyMarket,
    ],
  };
}

describe("calculateReconciliation — not enough cash", () => {
  it("shows the missing cash as a gap and moves nothing from empty tiers", () => {
    expect(resultOf(withCash(1000, 0, 0))).toMatchObject({
      cashGap: 5010,
      tierTargets: { longTerm: 0, reserve: 4010, shortTerm: 2000 },
      tierTransfers: [],
      unallocatedCash: 0,
    });
  });

  it("moves what long-term holds when that covers only part", () => {
    expect(resultOf(withCash(1000, 0, 3000))).toMatchObject({
      cashGap: 2010,
      tierTransfers: [
        { amount: 1000, from: LongTerm, to: ShortTerm },
        { amount: 2000, from: LongTerm, to: Reserve },
      ],
    });
  });

  it("counts the cash the ledgers hold as needed", () => {
    expect(
      resultOf({
        ...withCash(2000, 4010, 300),
        ledgers: [
          {
            cashBalance: 500,
            investmentBalance: 0,
            ledgerId: "ledger",
            monthlyInvestmentTarget: 0,
          },
        ],
      }),
    ).toMatchObject({
      cashGap: 200,
      tierTargets: { longTerm: 500 },
      tierTransfers: [],
      unallocatedCash: 0,
    });
  });

  it("shows the gap a buy leaves", () => {
    // $200 of spare cash and $300 to buy.
    expect(
      resultOf({
        ...withCash(2000, 4010, 200),
        holdingBalances: { stocks: 0 },
        holdings: [{ id: "stocks", targetPercent: 100 }],
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 300,
            ledgerId: "ledger",
            monthlyInvestmentTarget: 300,
          },
        ],
        posture: Posture.Aggressive,
      }),
    ).toMatchObject({ cashGap: 100, recommendedInvestment: 300 });
  });

  it.each([
    ["a buy", 600, 4610, [{ amount: 400, from: LongTerm, to: ShortTerm }]],
    [
      "a sale",
      -600,
      3410,
      [
        { amount: 1000, from: LongTerm, to: ShortTerm },
        { amount: 600, from: LongTerm, to: Reserve },
      ],
    ],
  ])("limits transfers to the cash %s leaves", (_name, trade, gap, moves) => {
    const result = resultOf({
      ...withCash(1000, 0, 1000),
      holdingBalances: { stocks: 1000 },
      holdings: [{ id: "stocks", targetPercent: 100 }],
      ledgers: [
        {
          cashBalance: 0,
          investmentBalance: 1000 + trade,
          ledgerId: "ledger",
          monthlyInvestmentTarget: trade,
        },
      ],
    });
    expect(result).toMatchObject({
      cashGap: gap,
      recommendedInvestment: trade,
      tierTransfers: moves,
    });
  });

  it("has no gap when there is enough cash", () => {
    expect(resultOf(withCash(1000, 0, 5010)).cashGap).toBe(0);
  });

  it("sends a reserve surplus to short-term before long-term", () => {
    expect(resultOf(withCash(1000, 6000, 0)).tierTransfers).toEqual([
      { amount: 1000, from: Reserve, to: ShortTerm },
      { amount: 990, from: Reserve, to: LongTerm },
    ]);
  });
});

describe("calculateReconciliation — long-term float", () => {
  function withFloat(targetFloat: number | undefined, longTerm: number) {
    const inputs = withCash(2000, 4010, longTerm);
    return resultOf({
      ...inputs,
      accounts: inputs.accounts?.map((a) =>
        a.id === moneyMarket.id ? { ...a, targetFloat } : a,
      ),
    });
  }

  it("keeps a covered float out of unallocated cash", () => {
    expect(withFloat(700, 1000)).toMatchObject({
      cashGap: 0,
      tierTargets: { longTerm: 1000 },
      unallocatedCash: 300,
    });
  });

  it("shows an uncovered float as a gap", () => {
    expect(withFloat(700, 500)).toMatchObject({
      cashGap: 200,
      tierTargets: { longTerm: 700 },
      unallocatedCash: 0,
    });
  });

  it("leaves all long-term cash unallocated when none is set", () => {
    expect(withFloat(undefined, 500)).toMatchObject({
      cashGap: 0,
      unallocatedCash: 500,
    });
  });

  it("still gives up cash that the bills need", () => {
    const inputs = withCash(1500, 4010, 700);
    expect(
      resultOf({
        ...inputs,
        accounts: inputs.accounts?.map((a) =>
          a.id === moneyMarket.id ? { ...a, targetFloat: 700 } : a,
        ),
      }),
    ).toMatchObject({
      cashGap: 500,
      tierTransfers: [{ amount: 500, from: LongTerm, to: ShortTerm }],
    });
  });
});

describe("calculateReconciliation — overspent ledgers", () => {
  function withLedgerCash(longTerm: number, cashBalances: number[]) {
    return resultOf({
      ...withCash(2000, 4010, longTerm),
      ledgers: cashBalances.map((cashBalance, index) => ({
        cashBalance,
        investmentBalance: 0,
        ledgerId: `ledger-${String(index)}`,
        monthlyInvestmentTarget: 0,
      })),
    });
  }

  it("doesn't count overspending as unallocated cash", () => {
    expect(withLedgerCash(800, [-100, 500])).toMatchObject({
      cashGap: 0,
      ledgerCash: 500,
      unallocatedCash: 300,
    });
  });

  it("doesn't lower the cash another ledger needs", () => {
    expect(withLedgerCash(400, [-100, 500]).cashGap).toBe(100);
  });

  it("needs nothing when every ledger is overspent", () => {
    expect(withLedgerCash(0, [-250])).toMatchObject({
      cashGap: 0,
      unallocatedCash: 0,
    });
  });
});
