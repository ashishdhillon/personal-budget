import { describe, expect, it } from "vitest";

import {
  expenseTypeFor,
  firebaseToReconciliationExpense,
  hasReplacedType,
  reconciliationExpenseToFirebase,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

describe("reconciliationExpenseToFirebase", () => {
  it("serializes all fields", () => {
    const result = reconciliationExpenseToFirebase({
      name: "Electric Bill",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 120,
    });
    expect(result).toEqual({
      name: "Electric Bill",
      type: "statement-balance",
      typicalAmount: 120,
    });
  });

  it.each([
    [ReconciliationExpenseType.NotSetAside, "not-set-aside"],
    [ReconciliationExpenseType.RunningBalance, "running-balance"],
    [ReconciliationExpenseType.StatementBalance, "statement-balance"],
  ])("stores the %s type as %s", (type, stored) => {
    expect(
      reconciliationExpenseToFirebase({
        name: "Internet",
        type,
        typicalAmount: 60,
      }).type,
    ).toBe(stored);
  });
});

describe("expenseTypeFor", () => {
  it.each([
    [undefined, ReconciliationExpenseType.StatementBalance],
    ["rewards", ReconciliationExpenseType.NotSetAside],
  ])("for card %s is %s", (cardId, type) => {
    expect(expenseTypeFor(cardId)).toBe(type);
  });
});

describe("hasReplacedType", () => {
  it.each([
    [ReconciliationExpenseType.RunningBalance, undefined, true],
    [ReconciliationExpenseType.NotSetAside, undefined, true],
    [ReconciliationExpenseType.NotSetAside, "rewards", false],
    [ReconciliationExpenseType.StatementBalance, undefined, false],
  ])("for a %s expense with card %s is %s", (type, cardId, expected) => {
    expect(hasReplacedType({ cardId, type })).toBe(expected);
  });
});

describe("an expense charged to a card", () => {
  it("reads as not set aside whatever type is stored", () => {
    expect(
      firebaseToReconciliationExpense("exp-1", {
        cardId: "rewards",
        name: "Streaming",
        type: "statement-balance",
        typicalAmount: 15,
      }).type,
    ).toBe(ReconciliationExpenseType.NotSetAside);
  });

  it("round-trips its card", () => {
    const expense = {
      cardId: "rewards",
      name: "Streaming",
      type: ReconciliationExpenseType.NotSetAside,
      typicalAmount: 15,
    };
    expect(
      firebaseToReconciliationExpense(
        "exp-1",
        reconciliationExpenseToFirebase(expense),
      ),
    ).toEqual({ id: "exp-1", ...expense });
  });
});

describe("an expense's fixed setting", () => {
  it.each([true, false])("round-trips %s", (isFixed) => {
    const expense = {
      isFixed,
      name: "Rent",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 1800,
    };
    expect(
      firebaseToReconciliationExpense(
        "exp-1",
        reconciliationExpenseToFirebase(expense),
      ).isFixed,
    ).toBe(isFixed);
  });
});

describe("firebaseToReconciliationExpense", () => {
  it("sets id from parameter", () => {
    const result = firebaseToReconciliationExpense("exp-1", {
      name: "Water Bill",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 45,
    });
    expect(result.id).toBe("exp-1");
  });

  it.each([
    ["not-set-aside", ReconciliationExpenseType.NotSetAside],
    ["running-balance", ReconciliationExpenseType.RunningBalance],
    ["statement-balance", ReconciliationExpenseType.StatementBalance],
  ])("reads a stored type of %s", (stored, type) => {
    const result = firebaseToReconciliationExpense("exp-1", {
      name: "Gas",
      type: stored,
      typicalAmount: 80,
    });
    expect(result.type).toBe(type);
  });

  it("rejects a record with no type", () => {
    expect(() =>
      firebaseToReconciliationExpense("exp-1", {
        name: "Gas",
        typicalAmount: 80,
      }),
    ).toThrow();
  });

  it("round-trips through serialization", () => {
    const original = {
      name: "Phone",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 90,
    };
    const firebase = reconciliationExpenseToFirebase(original);
    const result = firebaseToReconciliationExpense("exp-1", firebase);
    expect(result.name).toBe(original.name);
    expect(result.type).toBe(original.type);
    expect(result.typicalAmount).toBe(original.typicalAmount);
  });
});
