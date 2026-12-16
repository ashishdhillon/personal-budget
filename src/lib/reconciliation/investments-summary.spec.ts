import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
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
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";

function summaryOf(overrides: Partial<InvestmentsSummaryInput> = {}) {
  return computeInvestmentsSummary({
    accounts: [],
    hasCashAccounts: true,
    ledgerFigures: [],
    outcome: { holdingsNeeded: false, result: undefined },
    ...overrides,
  });
}

/** The recommendation worked out from `result`, with the holdings named. */
function recommendationOf(
  result: ReconciliationResult,
  accounts: InvestmentsSummaryInput["accounts"] = [],
) {
  return summaryOf({ accounts, outcome: { holdingsNeeded: false, result } })
    .recommendation;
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
});

describe("computeInvestmentsSummary — missing inputs", () => {
  it("asks for this month's balances when none of the setup is missing", () => {
    expect(summaryOf().recommendation).toEqual({ missing: "balances" });
  });

  it("asks for a holding when the ledgers invest but there are none", () => {
    expect(
      summaryOf({ outcome: { holdingsNeeded: true, result: undefined } })
        .recommendation,
    ).toEqual({ missing: "holdings" });
  });

  it("asks for a cash account before anything else", () => {
    expect(
      summaryOf({
        hasCashAccounts: false,
        outcome: { holdingsNeeded: true, result: undefined },
      }).recommendation,
    ).toEqual({ missing: "cashAccounts" });
  });
});

describe("computeInvestmentsSummary — recommendation", () => {
  it("takes the recommended amount from the result", () => {
    expect(
      recommendationOf(
        makeReconciliationResult({ recommendedInvestment: -240 }),
      ),
    ).toMatchObject({ recommendedAmount: -240 });
  });

  it("takes the trade breakdown from the result", () => {
    const trade = makeTradeBreakdown({ amount: -240, ledgerTarget: -240 });
    expect(recommendationOf(makeReconciliationResult({ trade }))).toMatchObject(
      { trade },
    );
  });

  it("names the holdings a buy is split across", () => {
    expect(
      recommendationOf(
        makeReconciliationResult({
          holdingAllocations: [{ accountId: "bonds", allocatedAmount: 300 }],
        }),
        [makeInvestmentAccount({ id: "bonds", name: "Bonds" })],
      ),
    ).toMatchObject({
      holdingSplit: [{ accountId: "bonds", accountName: "Bonds", amount: 300 }],
    });
  });

  it("leaves holdings with nothing to buy out of the split", () => {
    expect(
      recommendationOf(
        makeReconciliationResult({
          holdingAllocations: [{ accountId: "bonds", allocatedAmount: 0 }],
        }),
        [makeInvestmentAccount({ id: "bonds", name: "Bonds" })],
      ),
    ).toMatchObject({ holdingSplit: [] });
  });

  it("leaves a holding that isn't in the accounts out of the split", () => {
    expect(
      recommendationOf(
        makeReconciliationResult({
          holdingAllocations: [{ accountId: "gone", allocatedAmount: 60 }],
        }),
      ),
    ).toMatchObject({ holdingSplit: [] });
  });

  it("rounds each posture's trade to the cent", () => {
    expect(
      summaryOf({
        outcome: { holdingsNeeded: false, result: makeReconciliationResult() },
        tradeByPosture: {
          [Posture.Aggressive]: 200.004,
          [Posture.Balanced]: 0,
          [Posture.Conservative]: -299.996,
        },
      }).recommendation,
    ).toMatchObject({
      tradeByPosture: {
        [Posture.Aggressive]: 200,
        [Posture.Balanced]: 0,
        [Posture.Conservative]: -300,
      },
    });
  });

  it("leaves out each posture's trade while the month has no result", () => {
    expect(
      summaryOf({
        tradeByPosture: {
          [Posture.Aggressive]: 200,
          [Posture.Balanced]: 0,
          [Posture.Conservative]: -300,
        },
      }).recommendation,
    ).toEqual({ missing: "balances" });
  });
});
