import { describe, expect, it } from "vitest";

import {
  firebaseToReconciliationExpense,
  reconciliationExpenseToFirebase,
  ReconciliationExpenseType,
} from "./reconciliation-expenses";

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
