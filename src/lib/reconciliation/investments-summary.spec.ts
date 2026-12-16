import { describe, expect, it } from "vitest";

import {
  makeInvestmentAccount,
  makeLedgerMonthFigures,
  makeReconciliationResult,
  makeTradeBreakdown,
} from "@/lib/reconciliation/fixtures";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryInput,
} from "@/lib/reconciliation/investments-summary";

function summaryOf(overrides: Partial<InvestmentsSummaryInput> = {}) {
  return computeInvestmentsSummary({
    accounts: [],
    ledgerFigures: [],
    saved: undefined,
    ...overrides,
  });
}

describe("computeInvestmentsSummary — ledger totals", () => {
  const ledgerFigures = [
    makeLedgerMonthFigures({
      investmentBalance: 800,
      monthlyInvestmentTarget: 200,
    }),
    makeLedgerMonthFigures({
      investmentBalance: 750,
      ledgerId: "ledger-2",
      monthlyInvestmentTarget: -150,
    }),
  ];

  it("sums every ledger's investment portion", () => {
    expect(summaryOf({ ledgerFigures }).totalInvested).toBe(1550);
  });

  it("sums positive ledger targets as buys", () => {
    expect(summaryOf({ ledgerFigures }).buysTotal).toBe(200);
  });

  it("sums negative ledger targets as sells", () => {
    expect(summaryOf({ ledgerFigures }).sellsTotal).toBe(150);
  });

  it("recommends nothing until the month is saved", () => {
    expect(summaryOf({ ledgerFigures }).recommendation).toBeUndefined();
  });
});

describe("computeInvestmentsSummary — saved month", () => {
  it("takes the recommendation from the saved result", () => {
    expect(
      summaryOf({
        ledgerFigures: [
          makeLedgerMonthFigures({ monthlyInvestmentTarget: 900 }),
        ],
        saved: {
          change: "different",
          result: makeReconciliationResult({ recommendedInvestment: -240 }),
        },
      }).recommendation,
    ).toMatchObject({ change: "different", recommendedAmount: -240 });
  });

  it("takes the trade breakdown from the saved result", () => {
    const trade = makeTradeBreakdown({ amount: -240, ledgerTarget: -240 });
    expect(
      summaryOf({
        saved: {
          change: undefined,
          result: makeReconciliationResult({ trade }),
        },
      }).recommendation?.trade,
    ).toEqual(trade);
  });

  it("names the holdings a buy is split across", () => {
    expect(
      summaryOf({
        accounts: [makeInvestmentAccount({ id: "bonds", name: "Bonds" })],
        saved: {
          change: undefined,
          result: makeReconciliationResult({
            holdingAllocations: [{ accountId: "bonds", allocatedAmount: 300 }],
          }),
        },
      }).recommendation?.holdingSplit,
    ).toEqual([{ accountId: "bonds", accountName: "Bonds", amount: 300 }]);
  });

  it("leaves holdings with nothing to buy out of the split", () => {
    expect(
      summaryOf({
        saved: {
          change: undefined,
          result: makeReconciliationResult({
            holdingAllocations: [{ accountId: "gone", allocatedAmount: 0 }],
          }),
        },
      }).recommendation?.holdingSplit,
    ).toEqual([]);
  });

  it("leaves a deleted holding in the split without a name", () => {
    expect(
      summaryOf({
        saved: {
          change: undefined,
          result: makeReconciliationResult({
            holdingAllocations: [{ accountId: "gone", allocatedAmount: 60 }],
          }),
        },
      }).recommendation?.holdingSplit,
    ).toEqual([{ accountId: "gone", accountName: undefined, amount: 60 }]);
  });
});
