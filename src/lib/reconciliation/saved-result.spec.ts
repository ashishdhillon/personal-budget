import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { makeReconciliationResult } from "@/lib/reconciliation/fixtures";
import { resultOf } from "@/lib/reconciliation/reconciliation-result-tests/fixtures";
import { withCashGap } from "@/lib/reconciliation/saved-result";

const { LongTerm, Reserve, ShortTerm } = ReconciliationAccountTier;

describe("withCashGap", () => {
  it("replaces a negative long-term target with a gap", () => {
    expect(
      withCashGap(
        makeReconciliationResult({
          cashBalances: { longTerm: 0, reserve: 0, shortTerm: 1000 },
          ledgerCash: 0,
          recommendedInvestment: 0,
          tierTargets: { longTerm: -5010, reserve: 4010, shortTerm: 2000 },
          tierTransfers: [
            { amount: 1000, from: LongTerm, to: ShortTerm },
            { amount: 4010, from: LongTerm, to: Reserve },
          ],
          unallocatedCash: -5010,
        }),
      ),
    ).toMatchObject({
      cashGap: 5010,
      tierTargets: { longTerm: 0, reserve: 4010, shortTerm: 2000 },
      tierTransfers: [],
      unallocatedCash: 0,
    });
  });

  it("counts cash missing from the ledgers' portion", () => {
    expect(
      withCashGap(
        makeReconciliationResult({
          ledgerCash: 500,
          tierTargets: { longTerm: 300, reserve: 0, shortTerm: 0 },
          unallocatedCash: -200,
        }),
      ),
    ).toMatchObject({ cashGap: 200, tierTargets: { longTerm: 500 } });
  });

  it("matches today's result for the same balances when there is enough cash", () => {
    // Saved when a reserve surplus went through long-term, unrounded.
    const current = resultOf({
      accountBalances: { checking: 1000.1, mm: 500, savings: 4000 },
    });
    const saved = {
      ...current,
      cashGap: undefined,
      tierTransfers: [
        { amount: 1599.9, from: LongTerm, to: ShortTerm },
        { amount: 2000, from: Reserve, to: LongTerm },
      ],
    };
    expect(withCashGap(saved)).toEqual(current);
  });

  it("leaves out a long-term float, which the saved result didn't count", () => {
    expect(
      withCashGap(
        makeReconciliationResult({
          ledgerCash: 500,
          tierTargets: { longTerm: 2000, reserve: 0, shortTerm: 0 },
          unallocatedCash: 0,
        }),
      ).unallocatedCash,
    ).toBe(1500);
  });

  it("limits transfers to the cash the saved buy left", () => {
    expect(
      withCashGap(
        makeReconciliationResult({
          cashBalances: { longTerm: 1000, reserve: 0, shortTerm: 1000 },
          ledgerCash: 0,
          recommendedInvestment: 600,
          tierTargets: { longTerm: -4610, reserve: 4010, shortTerm: 2000 },
        }),
      ),
    ).toMatchObject({
      cashGap: 4610,
      tierTransfers: [{ amount: 400, from: LongTerm, to: ShortTerm }],
    });
  });
});
