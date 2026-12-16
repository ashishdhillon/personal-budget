import { describe, expect, it } from "vitest";

import {
  budgetLedgerSavingsGoalToFirebase,
  firebaseToBudgetLedgerSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";

describe("budgetLedgerSavingsGoalToFirebase", () => {
  it("serializes all fields", () => {
    const result = budgetLedgerSavingsGoalToFirebase({
      name: "Emergency Fund",
      targetAmount: 10000,
      priority: 1,
      kind: "single",
      closedPeriods: [],
      purchases: [],
    });
    expect(result).toEqual({
      name: "Emergency Fund",
      targetAmount: 10000,
      priority: 1,
      kind: "single",
    });
  });
});

describe("budgetLedgerSavingsGoalToFirebase purchases", () => {
  it("stores purchases keyed by their id", () => {
    const result = budgetLedgerSavingsGoalToFirebase({
      name: "Trip",
      targetAmount: 3000,
      priority: 1,
      kind: "single",
      closedPeriods: [],
      purchases: [
        { id: "p1", amount: 640, date: "2026-03-09", transactionId: "txn-1" },
      ],
    });
    expect(result.purchases).toEqual({
      p1: { amount: 640, date: "2026-03-09", transactionId: "txn-1" },
    });
  });

  it("omits purchases when there are none", () => {
    const result = budgetLedgerSavingsGoalToFirebase({
      name: "Trip",
      targetAmount: 3000,
      priority: 1,
      kind: "single",
      closedPeriods: [],
      purchases: [],
    });
    expect("purchases" in result).toBe(false);
  });
});

describe("firebaseToBudgetLedgerSavingsGoal purchases", () => {
  it("reads purchases oldest first", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Trip",
      targetAmount: 3000,
      priority: 1,
      kind: "single",
      purchases: {
        later: { amount: 80, date: "2026-05-01", transactionId: "txn-2" },
        earlier: { amount: 640, date: "2026-03-09" },
      },
    });
    expect(result.purchases).toEqual([
      { id: "earlier", amount: 640, date: "2026-03-09" },
      { id: "later", amount: 80, date: "2026-05-01", transactionId: "txn-2" },
    ]);
  });

  it("has no purchases when the record stores none", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Trip",
      targetAmount: 3000,
      priority: 1,
    });
    expect(result.purchases).toEqual([]);
  });
});

describe("firebaseToBudgetLedgerSavingsGoal", () => {
  it("sets id and ledgerId from parameters", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Emergency Fund",
      targetAmount: 10000,
      priority: 1,
    });
    expect(result.id).toBe("goal-1");
    expect(result.ledgerId).toBe("ledger-1");
  });

  it("preserves all numeric fields", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Car",
      targetAmount: 5000,
      priority: 3,
    });
    expect(result.targetAmount).toBe(5000);
    expect(result.priority).toBe(3);
  });

  it("round-trips through serialization", () => {
    const original = {
      name: "House Down Payment",
      targetAmount: 50000,
      priority: 1,
      kind: "multi" as const,
      createdAt: "2026-01-10",
      closedAt: "2026-04-02",
      deletedAt: "2026-04-02",
      closedPeriods: [{ closedAt: "2026-02-01", reopenedAt: "2026-03-01" }],
      priorSettings: { "2026-03-15": { priority: 2, targetAmount: 40000 } },
      purchases: [],
    };
    const firebase = budgetLedgerSavingsGoalToFirebase(original);
    const result = firebaseToBudgetLedgerSavingsGoal(
      "goal-99",
      "ledger-abc",
      firebase,
    );
    expect(result.name).toBe(original.name);
    expect(result.targetAmount).toBe(original.targetAmount);
    expect(result.createdAt).toBe("2026-01-10");
    expect(result.closedPeriods).toEqual(original.closedPeriods);
    expect(result.priorSettings).toEqual(original.priorSettings);
    expect(result.priority).toBe(original.priority);
    expect(result.kind).toBe("multi");
    expect(result.closedAt).toBe("2026-04-02");
    expect(result.deletedAt).toBe("2026-04-02");
  });

  it("ignores a fundedAmount stored before funding was derived", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Legacy",
      targetAmount: 1000,
      fundedAmount: 400,
      priority: 2,
    });
    expect("fundedAmount" in result).toBe(false);
  });

  it("reads a record with no creation day as having none", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Legacy",
      targetAmount: 1000,
      priority: 2,
    });
    expect(result.createdAt).toBeUndefined();
  });

  it("reads closed periods oldest first", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Trip",
      targetAmount: 1000,
      priority: 1,
      closedPeriods: {
        "2026-05-01": { closedAt: "2026-05-01", reopenedAt: "2026-06-01" },
        "2026-02-01": { closedAt: "2026-02-01", reopenedAt: "2026-03-01" },
      },
    });
    expect(result.closedPeriods.map((p) => p.closedAt)).toEqual([
      "2026-02-01",
      "2026-05-01",
    ]);
  });

  it("throws on a schema mismatch instead of producing undefined", () => {
    expect(() =>
      firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
        name: "Broken",
        targetAmount: "not-a-number",
        priority: 1,
      }),
    ).toThrow();
  });
});

describe("firebaseToBudgetLedgerSavingsGoal kind and closing", () => {
  it("reads a goal stored without a kind or purchases as single-purchase", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Laptop",
      targetAmount: 1500,
      priority: 1,
    });
    expect(result.kind).toBe("single");
  });

  it("reads a goal stored with purchases but no kind as multi-purchase", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Trip",
      targetAmount: 3000,
      priority: 1,
      purchases: { p1: { amount: 400, date: "2026-03-09" } },
    });
    expect(result.kind).toBe("multi");
  });

  it("rejects a closing day that is not a calendar day", () => {
    expect(() =>
      firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
        name: "Laptop",
        targetAmount: 1500,
        priority: 1,
        closedAt: "yesterday",
      }),
    ).toThrow();
  });

  it("reads a goal stored without closedAt as open", () => {
    const result = firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
      name: "Laptop",
      targetAmount: 1500,
      priority: 1,
      kind: "multi",
    });
    expect("closedAt" in result).toBe(false);
  });

  it("rejects an unknown kind", () => {
    expect(() =>
      firebaseToBudgetLedgerSavingsGoal("goal-1", "ledger-1", {
        name: "Laptop",
        targetAmount: 1500,
        priority: 1,
        kind: "several",
      }),
    ).toThrow();
  });
});

describe("budgetLedgerSavingsGoalToFirebase closing", () => {
  it("omits closedAt for an open goal", () => {
    const result = budgetLedgerSavingsGoalToFirebase({
      name: "Laptop",
      targetAmount: 1500,
      priority: 1,
      kind: "single",
      closedPeriods: [],
      purchases: [],
    });
    expect("closedAt" in result).toBe(false);
  });
});
