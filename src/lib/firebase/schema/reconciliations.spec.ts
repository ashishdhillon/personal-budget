import { describe, expect, it } from "vitest";

import {
  firebaseToReconciliation,
  reconciliationToFirebase,
} from "@/lib/firebase/schema/reconciliations";
import {
  makeReconciliation,
  makeReconciliationResult,
  makeTradeBreakdown,
} from "@/lib/reconciliation/fixtures";

describe("reconciliationToFirebase", () => {
  it("stores the save time as an ISO string", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({ savedAt: new Date("2026-10-31T12:30:00.000Z") }),
    );
    expect(stored.savedAt).toBe("2026-10-31T12:30:00.000Z");
  });

  it("keys holding allocations by holding id", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({
        result: makeReconciliationResult({
          holdingAllocations: [
            { accountId: "holding-a", allocatedAmount: 210 },
            { accountId: "holding-b", allocatedAmount: 90 },
          ],
        }),
      }),
    );
    expect(stored.result?.holdingAllocations).toEqual({
      "holding-a": 210,
      "holding-b": 90,
    });
  });

  it("omits the result when the entries were incomplete", () => {
    const incomplete = makeReconciliation({ result: undefined });
    expect("result" in reconciliationToFirebase(incomplete)).toBe(false);
  });

  it("does not store the month, which is the record's key", () => {
    expect("month" in reconciliationToFirebase(makeReconciliation())).toBe(
      false,
    );
  });
});

describe("firebaseToReconciliation", () => {
  it("reads a month saved before cards existed as having no card balances", () => {
    const stored = reconciliationToFirebase(makeReconciliation());
    expect(
      firebaseToReconciliation("2026-09", {
        ...stored,
        cardBalances: undefined,
      }).cardBalances,
    ).toEqual({});
  });

  it("round-trips a saved reconciliation", () => {
    const reconciliation = makeReconciliation({ month: "2026-09" });
    expect(
      firebaseToReconciliation(
        "2026-09",
        reconciliationToFirebase(reconciliation),
      ),
    ).toEqual(reconciliation);
  });

  it("sets the month from the record's key", () => {
    const stored = reconciliationToFirebase(makeReconciliation());
    expect(firebaseToReconciliation("2025-04", stored).month).toBe("2025-04");
  });

  it("reads collections RTDB dropped as empty", () => {
    const parsed = firebaseToReconciliation("2026-11", {
      alreadyInvestedThisMonth: 0,
      result: {
        cashBalances: { longTerm: 0, reserve: 0, shortTerm: 0 },
        grossInvestmentTarget: 0,
        investmentMargin: 0,
        ledgerCash: 0,
        recommendedInvestment: -40,
        tierTargets: { longTerm: 0, reserve: 0, shortTerm: 0 },
        unallocatedCash: 0,
      },
      savedAt: "2026-11-30T18:00:00.000Z",
    });
    expect({
      accountBalances: parsed.accountBalances,
      expenseAmounts: parsed.expenseAmounts,
      holdingAllocations: parsed.result?.holdingAllocations,
      holdingBalances: parsed.holdingBalances,
      tierTransfers: parsed.result?.tierTransfers,
    }).toEqual({
      accountBalances: {},
      expenseAmounts: {},
      holdingAllocations: [],
      holdingBalances: {},
      tierTransfers: [],
    });
  });

  it("reads back the saved cash gap", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({ result: makeReconciliationResult({ cashGap: 75 }) }),
    );
    expect(firebaseToReconciliation("2026-09", stored).result?.cashGap).toBe(
      75,
    );
  });

  it("works out the gap of a month saved before it was stored", () => {
    const parsed = firebaseToReconciliation("2026-11", {
      alreadyInvestedThisMonth: 0,
      result: {
        cashBalances: { longTerm: 0, reserve: 0, shortTerm: 1000 },
        grossInvestmentTarget: 0,
        investmentMargin: 0,
        ledgerCash: 0,
        recommendedInvestment: 0,
        tierTargets: { longTerm: -5010, reserve: 4010, shortTerm: 2000 },
        unallocatedCash: -5010,
      },
      savedAt: "2026-11-30T18:00:00.000Z",
    });
    expect(parsed.result).toMatchObject({
      cashGap: 5010,
      tierTargets: { longTerm: 0 },
    });
  });

  it("reads back the saved trade breakdown", () => {
    const trade = makeTradeBreakdown();
    const stored = reconciliationToFirebase(
      makeReconciliation({ result: makeReconciliationResult({ trade }) }),
    );
    expect(firebaseToReconciliation("2026-09", stored).result?.trade).toEqual(
      trade,
    );
  });

  it("stores no ledger target for a trade with no ledgers", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({
        result: makeReconciliationResult({
          trade: makeTradeBreakdown({
            ledgerTarget: undefined,
            rule: "noLedgers",
          }),
        }),
      }),
    );
    expect(stored.result?.trade).not.toHaveProperty("ledgerTarget");
  });

  it("drops a trade breakdown it can't read but keeps the month", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({ result: makeReconciliationResult() }),
    );
    const parsed = firebaseToReconciliation("2026-09", {
      ...stored,
      result: { ...stored.result, trade: { posture: "reckless" } },
    });
    expect(parsed.result?.trade).toBeUndefined();
  });

  it("drops a trade breakdown whose rule doesn't fit its ledgers", () => {
    const stored = reconciliationToFirebase(
      makeReconciliation({
        result: makeReconciliationResult({
          trade: makeTradeBreakdown({ rule: "noLedgers" }),
        }),
      }),
    );
    expect(
      firebaseToReconciliation("2026-09", stored).result?.trade,
    ).toBeUndefined();
  });

  it("leaves the result absent when none was saved", () => {
    const parsed = firebaseToReconciliation("2026-11", {
      accountBalances: { "account-a": 900 },
      alreadyInvestedThisMonth: 0,
      savedAt: "2026-11-30T18:00:00.000Z",
    });
    expect(parsed.result).toBeUndefined();
  });

  it("rejects a record without a save time", () => {
    expect(() =>
      firebaseToReconciliation("2026-11", { alreadyInvestedThisMonth: 0 }),
    ).toThrow();
  });

  it.each([
    ["that isn't a timestamp", "yesterday"],
    ["that isn't in UTC", "2026-11-30T18:00:00.000+02:00"],
  ])("rejects a save time %s", (_name, savedAt) => {
    expect(() =>
      firebaseToReconciliation("2026-11", {
        alreadyInvestedThisMonth: 0,
        savedAt,
      }),
    ).toThrow();
  });
});
