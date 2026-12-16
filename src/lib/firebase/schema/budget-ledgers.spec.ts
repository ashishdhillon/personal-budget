import { describe, expect, it } from "vitest";

import {
  budgetLedgerToFirebase,
  firebaseToBudgetLedger,
} from "@/lib/firebase/schema/budget-ledgers";

describe("budgetLedgerToFirebase", () => {
  it("converts undefined cashCap to null", () => {
    const result = budgetLedgerToFirebase({
      name: "Car Maintenance",
      cashCap: undefined,
    });
    expect(result.cashCap).toBeNull();
  });

  it("preserves numeric cashCap", () => {
    const result = budgetLedgerToFirebase({
      name: "Groceries",
      cashCap: 500,
    });
    expect(result.cashCap).toBe(500);
  });

  it("serializes name", () => {
    const result = budgetLedgerToFirebase({
      name: "Utilities",
      cashCap: undefined,
    });
    expect(result.name).toBe("Utilities");
  });
});

describe("firebaseToBudgetLedger", () => {
  it("sets id from parameter", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Entertainment",
      cashCap: null,
    });
    expect(result.id).toBe("ledger-1");
  });

  it("converts null cashCap to undefined", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Dining",
      cashCap: null,
    });
    expect(result.cashCap).toBeUndefined();
  });

  it("reads a record with no cashCap field as un-capped (undefined)", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Emergency Fund",
    });
    expect(result.cashCap).toBeUndefined();
  });

  it("preserves numeric cashCap", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Travel",
      cashCap: 2000,
    });
    expect(result.cashCap).toBe(2000);
  });

  it("round-trips cashCap null/undefined", () => {
    const firebase = budgetLedgerToFirebase({
      name: "Misc",
      cashCap: undefined,
    });
    const result = firebaseToBudgetLedger("l-1", firebase);
    expect(result.cashCap).toBeUndefined();
  });
});

describe("ledger priorSettings", () => {
  it("stores a recorded no-cap entry as false", () => {
    const result = budgetLedgerToFirebase({
      name: "Savings",
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: undefined } },
    });
    expect(result.priorSettings).toEqual({ "2026-03-05": { cashCap: false } });
  });

  it("stores no priorSettings when there are none", () => {
    const result = budgetLedgerToFirebase({ name: "Savings", cashCap: 500 });
    expect(result.priorSettings).toBeUndefined();
  });

  it("reads a stored false cap as no cap", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Savings",
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: false } },
    });
    expect(result.priorSettings).toEqual({
      "2026-03-05": { cashCap: undefined },
    });
  });

  it("reads a stored cap", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Savings",
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: 200 } },
    });
    expect(result.priorSettings).toEqual({ "2026-03-05": { cashCap: 200 } });
  });

  it("reads a ledger without priorSettings as never changed", () => {
    const result = firebaseToBudgetLedger("ledger-1", {
      name: "Savings",
      cashCap: 500,
    });
    expect(result.priorSettings).toBeUndefined();
  });
});
