import { describe, expect, it } from "vitest";

import type { FirebaseBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import type { StoredUserData } from "@/lib/goal-move-with-funding";
import {
  purchaseCancelledOnReopen,
  reopenGoalCancellingPurchase,
} from "@/lib/goal-reopen";

const REOPEN = {
  ledgerId: "fun",
  goalId: "concert",
  reopenedAt: "2026-04-01",
};

function makeStoredGoal(
  overrides: Partial<FirebaseBudgetLedgerSavingsGoal> = {},
): FirebaseBudgetLedgerSavingsGoal {
  return {
    name: "Concert",
    targetAmount: 150,
    priority: 1,
    kind: "single",
    closedAt: "2026-02-20",
    purchases: {
      p1: { amount: 140, date: "2026-02-20", transactionId: "tx-concert" },
    },
    ...overrides,
  };
}

function makeData(
  goal: FirebaseBudgetLedgerSavingsGoal = makeStoredGoal(),
): StoredUserData {
  return {
    budgetLedgerSavingsGoals: {
      fun: {
        concert: goal,
        trip: { name: "Trip", targetAmount: 900, priority: 1, kind: "multi" },
      },
    },
    budgetLedgerTransactions: {
      fun: {
        "tx-concert": {
          type: "expense",
          date: "2026-02-21",
          amount: 145,
          description: "Front row",
          notes: "Gate B",
          createdAt: "2026-02-21T10:00:00.000Z",
          order: "V",
          goalId: "concert",
        },
        "tx-pay": {
          type: "deposit",
          date: "2026-02-01",
          amount: 500,
          description: "Pay",
          createdAt: "2026-02-01T10:00:00.000Z",
          order: "V",
        },
      },
    },
  };
}

function reopened(data = makeData()) {
  const result = reopenGoalCancellingPurchase(data, REOPEN);
  if (!result.ok) throw new Error("expected the goal to reopen");
  return result;
}

describe("reopenGoalCancellingPurchase — a single-purchase goal", () => {
  it("removes the purchase from the goal", () => {
    expect(
      reopened().data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]?.purchases,
    ).toBeUndefined();
  });

  it("removes the purchase's expense from the ledger", () => {
    expect(
      reopened().data.budgetLedgerTransactions?.["fun"]?.["tx-concert"],
    ).toBeUndefined();
  });

  it("keeps the ledger's other transactions", () => {
    expect(
      reopened().data.budgetLedgerTransactions?.["fun"]?.["tx-pay"],
    ).toBeDefined();
  });

  it("records no closed period for the closing its purchase caused", () => {
    expect(
      reopened().data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]
        ?.closedPeriods,
    ).toBeUndefined();
  });

  it("keeps the goal's earlier closed periods", () => {
    const earlier = {
      "2026-01-10": { closedAt: "2026-01-10", reopenedAt: "2026-01-15" },
    };
    const data = makeData(makeStoredGoal({ closedPeriods: earlier }));
    expect(
      reopened(data).data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]
        ?.closedPeriods,
    ).toEqual(earlier);
  });

  it("opens the goal", () => {
    expect(
      reopened().data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]?.closedAt,
    ).toBeUndefined();
  });

  it("returns the cancelled purchase as its expense recorded it", () => {
    expect(reopened().cancelled).toEqual({
      amount: 145,
      date: "2026-02-21",
      description: "Front row",
      notes: "Gate B",
    });
  });

  it("falls back on the purchase when its expense is gone", () => {
    const data = makeData();
    delete data.budgetLedgerTransactions?.["fun"]?.["tx-concert"];
    expect(reopened(data).cancelled).toEqual({
      amount: 140,
      date: "2026-02-20",
      description: "",
      notes: "",
    });
  });

  it("cancels only the latest purchase of a goal with several", () => {
    const data = makeData(
      makeStoredGoal({
        purchases: {
          p0: { amount: 10, date: "2026-02-01" },
          p1: { amount: 140, date: "2026-02-20", transactionId: "tx-concert" },
        },
      }),
    );
    expect(
      Object.keys(
        reopened(data).data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]
          ?.purchases ?? {},
      ),
    ).toEqual(["p0"]);
  });
});

describe("reopenGoalCancellingPurchase — other goals", () => {
  it("keeps a multi-purchase goal's purchases", () => {
    const data = makeData(makeStoredGoal({ kind: "multi" }));
    expect(
      Object.keys(
        reopened(data).data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]
          ?.purchases ?? {},
      ),
    ).toEqual(["p1"]);
  });

  it("keeps a multi-purchase goal's expenses", () => {
    const data = makeData(makeStoredGoal({ kind: "multi" }));
    expect(
      reopened(data).data.budgetLedgerTransactions?.["fun"]?.["tx-concert"],
    ).toBeDefined();
  });

  it("keeps a multi-purchase goal's closed days as a closed period", () => {
    const data = makeData(makeStoredGoal({ kind: "multi" }));
    expect(
      reopened(data).data.budgetLedgerSavingsGoals?.["fun"]?.["concert"]
        ?.closedPeriods,
    ).toEqual({
      "2026-02-20": { closedAt: "2026-02-20", reopenedAt: "2026-04-01" },
    });
  });

  it("cancels nothing for a multi-purchase goal", () => {
    const data = makeData(makeStoredGoal({ kind: "multi" }));
    expect(reopened(data).cancelled).toBeUndefined();
  });

  it("refuses a goal already open", () => {
    const data = makeData(makeStoredGoal({ closedAt: undefined }));
    expect(reopenGoalCancellingPurchase(data, REOPEN)).toEqual({ ok: false });
  });

  it("refuses a goal deleted meanwhile", () => {
    const data = makeData(makeStoredGoal({ deletedAt: "2026-03-01" }));
    expect(reopenGoalCancellingPurchase(data, REOPEN)).toEqual({ ok: false });
  });

  it("refuses a goal that is gone", () => {
    expect(
      reopenGoalCancellingPurchase(makeData(), { ...REOPEN, goalId: "boat" }),
    ).toEqual({ ok: false });
  });
});

describe("purchaseCancelledOnReopen", () => {
  it("is the single-purchase goal's latest purchase", () => {
    expect(
      purchaseCancelledOnReopen({
        kind: "single",
        purchases: [
          { id: "a", amount: 10, date: "2026-02-01" },
          { id: "b", amount: 20, date: "2026-02-03" },
          { id: "c", amount: 30, date: "2026-02-02" },
        ],
      })?.id,
    ).toBe("b");
  });

  it("is nothing for a multi-purchase goal", () => {
    expect(
      purchaseCancelledOnReopen({
        kind: "multi",
        purchases: [{ id: "a", amount: 10, date: "2026-02-01" }],
      }),
    ).toBeUndefined();
  });
});
