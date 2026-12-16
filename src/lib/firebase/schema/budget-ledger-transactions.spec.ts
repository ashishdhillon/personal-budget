import { describe, expect, it } from "vitest";

import {
  budgetLedgerTransactionToFirebase,
  BudgetLedgerTransactionType,
  firebaseToBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";

describe("budgetLedgerTransactionToFirebase", () => {
  it("serializes date to ISO string", () => {
    const date = new Date("2024-03-15T12:00:00.000Z");
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Deposit,
      date,
      amount: 100,
      description: "Test deposit",
    });
    expect(result.date).toBe("2024-03-15T12:00:00.000Z");
  });

  it("preserves enum value", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: new Date(),
      amount: 50,
      description: "Test expense",
    });
    expect(result.type).toBe("expense");
  });
});

describe("firebaseToBudgetLedgerTransaction", () => {
  it("sets id and ledgerId from parameters", () => {
    const result = firebaseToBudgetLedgerTransaction("txn-1", "ledger-1", {
      type: BudgetLedgerTransactionType.Deposit,
      date: "2024-03-15T12:00:00.000Z",
      amount: 200,
      description: "Income",
    });
    expect(result.id).toBe("txn-1");
    expect(result.ledgerId).toBe("ledger-1");
  });

  it("parses ISO date string to Date object", () => {
    const result = firebaseToBudgetLedgerTransaction("txn-1", "ledger-1", {
      type: BudgetLedgerTransactionType.Deposit,
      date: "2024-06-01T00:00:00.000Z",
      amount: 100,
      description: "Test",
    });
    expect(result.date).toEqual(new Date("2024-06-01T00:00:00.000Z"));
  });

  it("preserves enum value", () => {
    const result = firebaseToBudgetLedgerTransaction("txn-1", "ledger-1", {
      type: BudgetLedgerTransactionType.Expense,
      date: "2024-06-01T00:00:00.000Z",
      amount: 75,
      description: "Groceries",
    });
    expect(result.type).toBe(BudgetLedgerTransactionType.Expense);
  });

  it("round-trips date through serialization", () => {
    const date = new Date("2024-09-20T08:30:00.000Z");
    const firebase = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Deposit,
      date,
      amount: 500,
      description: "Round trip",
    });
    const result = firebaseToBudgetLedgerTransaction("id-1", "lid-1", firebase);
    expect(result.date.toISOString()).toBe(date.toISOString());
  });
});

describe("budget ledger transaction goalId", () => {
  it("stores the goal of a goal purchase", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: new Date("2026-03-09T12:00:00.000Z"),
      amount: 400,
      description: "Airfare",
      goalId: "vacation",
    });
    expect(result.goalId).toBe("vacation");
  });

  it("omits goalId for an expense entered directly", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: new Date("2026-03-09T12:00:00.000Z"),
      amount: 40,
      description: "Groceries",
    });
    expect("goalId" in result).toBe(false);
  });

  it("reads the goal of a goal purchase", () => {
    const result = firebaseToBudgetLedgerTransaction("tx-2", "ledger-1", {
      type: "expense",
      date: "2026-03-09T12:00:00.000Z",
      amount: 400,
      description: "Airfare",
      goalId: "vacation",
    });
    expect(result.goalId).toBe("vacation");
  });
});

describe("budget ledger transaction notes", () => {
  it("stores the notes of an expense", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: new Date("2026-03-09T12:00:00.000Z"),
      amount: 400,
      description: "Airfare",
      notes: "Booking ref QX4T7B",
    });
    expect(result.notes).toBe("Booking ref QX4T7B");
  });

  it("omits notes for an expense without them", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: new Date("2026-03-09T12:00:00.000Z"),
      amount: 40,
      description: "Groceries",
    });
    expect("notes" in result).toBe(false);
  });

  it("reads the notes of an expense", () => {
    const result = firebaseToBudgetLedgerTransaction("tx-2", "ledger-1", {
      type: "expense",
      date: "2026-03-09T12:00:00.000Z",
      amount: 400,
      description: "Airfare",
      notes: "Booking ref QX4T7B",
    });
    expect(result.notes).toBe("Booking ref QX4T7B");
  });
});
