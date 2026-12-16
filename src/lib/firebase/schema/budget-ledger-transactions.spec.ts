import { describe, expect, it, vi } from "vitest";

import {
  type BudgetLedgerTransaction,
  budgetLedgerTransactionToFirebase,
  BudgetLedgerTransactionType,
  firebaseToBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";

function makeEntry(
  overrides: Partial<Omit<BudgetLedgerTransaction, "id" | "ledgerId">> = {},
): Omit<BudgetLedgerTransaction, "id" | "ledgerId"> {
  return {
    type: BudgetLedgerTransactionType.Deposit,
    date: "2024-03-15",
    amount: 100,
    description: "Test deposit",
    createdAt: new Date("2024-03-15T18:04:05.123Z"),
    order: "V",
    ...overrides,
  };
}

function makeRecord(overrides: Record<string, unknown> = {}) {
  return {
    type: BudgetLedgerTransactionType.Deposit,
    date: "2024-06-01",
    amount: 100,
    description: "Test",
    createdAt: "2024-06-01T09:30:00.250Z",
    order: "V",
    ...overrides,
  };
}

describe("budgetLedgerTransactionToFirebase", () => {
  it("stores the calendar day as written", () => {
    const result = budgetLedgerTransactionToFirebase(
      makeEntry({ date: "2024-03-17" }),
    );
    expect(result.date).toBe("2024-03-17");
  });

  it("stores the entry time as a UTC timestamp to the millisecond", () => {
    const result = budgetLedgerTransactionToFirebase(
      makeEntry({ createdAt: new Date("2024-03-15T18:04:05.123Z") }),
    );
    expect(result.createdAt).toBe("2024-03-15T18:04:05.123Z");
  });

  it("stores the order key", () => {
    const result = budgetLedgerTransactionToFirebase(
      makeEntry({ order: "a1" }),
    );
    expect(result.order).toBe("a1");
  });

  it("throws on an order key that is not an order key", () => {
    expect(() =>
      budgetLedgerTransactionToFirebase(makeEntry({ order: "" })),
    ).toThrow();
  });

  it("preserves enum value", () => {
    const result = budgetLedgerTransactionToFirebase(
      makeEntry({ type: BudgetLedgerTransactionType.Expense }),
    );
    expect(result.type).toBe("expense");
  });

  it("stores the picked day unchanged on a New York evening", () => {
    const originalTZ = process.env["TZ"];
    process.env["TZ"] = "America/New_York";
    // 9pm on Dec 15 in New York, already Dec 16 in UTC.
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-16T02:00:00Z"),
    });
    try {
      const result = budgetLedgerTransactionToFirebase(
        makeEntry({ date: "2026-12-15", createdAt: new Date() }),
      );
      expect(result.date).toBe("2026-12-15");
    } finally {
      vi.useRealTimers();
      if (originalTZ === undefined) delete process.env["TZ"];
      else process.env["TZ"] = originalTZ;
    }
  });

  it("throws on a date that is not a calendar day", () => {
    expect(() =>
      budgetLedgerTransactionToFirebase(makeEntry({ date: "" })),
    ).toThrow();
  });
});

describe("firebaseToBudgetLedgerTransaction", () => {
  it("sets id and ledgerId from parameters", () => {
    const result = firebaseToBudgetLedgerTransaction(
      "txn-1",
      "ledger-1",
      makeRecord(),
    );
    expect(result.id).toBe("txn-1");
    expect(result.ledgerId).toBe("ledger-1");
  });

  it("reads the calendar day as stored", () => {
    const result = firebaseToBudgetLedgerTransaction(
      "txn-1",
      "ledger-1",
      makeRecord({ date: "2024-06-02" }),
    );
    expect(result.date).toBe("2024-06-02");
  });

  it("reads the entry time", () => {
    const result = firebaseToBudgetLedgerTransaction(
      "txn-1",
      "ledger-1",
      makeRecord({ createdAt: "2024-06-01T09:30:00.250Z" }),
    );
    expect(result.createdAt.getTime()).toBe(
      Date.parse("2024-06-01T09:30:00.250Z"),
    );
  });

  it("reads the order key", () => {
    const result = firebaseToBudgetLedgerTransaction(
      "txn-1",
      "ledger-1",
      makeRecord({ order: "a1" }),
    );
    expect(result.order).toBe("a1");
  });

  it("rejects a record without an order key", () => {
    expect(() =>
      firebaseToBudgetLedgerTransaction(
        "txn-1",
        "ledger-1",
        makeRecord({ order: undefined }),
      ),
    ).toThrow();
  });

  it("rejects a record without an entry time", () => {
    expect(() =>
      firebaseToBudgetLedgerTransaction(
        "txn-1",
        "ledger-1",
        makeRecord({ createdAt: undefined }),
      ),
    ).toThrow();
  });

  it("rejects a stored ISO timestamp as the date", () => {
    expect(() =>
      firebaseToBudgetLedgerTransaction(
        "txn-1",
        "ledger-1",
        makeRecord({ date: "2024-06-01T00:00:00.000Z" }),
      ),
    ).toThrow();
  });

  it("rejects a day that does not exist", () => {
    expect(() =>
      firebaseToBudgetLedgerTransaction(
        "txn-1",
        "ledger-1",
        makeRecord({ date: "2024-02-30" }),
      ),
    ).toThrow();
  });

  it("preserves enum value", () => {
    const result = firebaseToBudgetLedgerTransaction(
      "txn-1",
      "ledger-1",
      makeRecord({ type: BudgetLedgerTransactionType.Expense }),
    );
    expect(result.type).toBe(BudgetLedgerTransactionType.Expense);
  });
});

describe("budget ledger transaction goalId", () => {
  it("stores the goal of a goal purchase", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: "2026-03-09",
      createdAt: new Date("2026-03-09T12:00:00.000Z"),
      order: "V",
      amount: 400,
      description: "Airfare",
      goalId: "vacation",
    });
    expect(result.goalId).toBe("vacation");
  });

  it("omits goalId for an expense entered directly", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: "2026-03-09",
      createdAt: new Date("2026-03-09T12:00:00.000Z"),
      order: "V",
      amount: 40,
      description: "Groceries",
    });
    expect("goalId" in result).toBe(false);
  });

  it("reads the goal of a goal purchase", () => {
    const result = firebaseToBudgetLedgerTransaction("tx-2", "ledger-1", {
      type: "expense",
      date: "2026-03-09",
      createdAt: "2026-03-09T12:00:00.000Z",
      order: "V",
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
      date: "2026-03-09",
      createdAt: new Date("2026-03-09T12:00:00.000Z"),
      order: "V",
      amount: 400,
      description: "Airfare",
      notes: "Booking ref QX4T7B",
    });
    expect(result.notes).toBe("Booking ref QX4T7B");
  });

  it("omits notes for an expense without them", () => {
    const result = budgetLedgerTransactionToFirebase({
      type: BudgetLedgerTransactionType.Expense,
      date: "2026-03-09",
      createdAt: new Date("2026-03-09T12:00:00.000Z"),
      order: "V",
      amount: 40,
      description: "Groceries",
    });
    expect("notes" in result).toBe(false);
  });

  it("reads the notes of an expense", () => {
    const result = firebaseToBudgetLedgerTransaction("tx-2", "ledger-1", {
      type: "expense",
      date: "2026-03-09",
      createdAt: "2026-03-09T12:00:00.000Z",
      order: "V",
      amount: 400,
      description: "Airfare",
      notes: "Booking ref QX4T7B",
    });
    expect(result.notes).toBe("Booking ref QX4T7B");
  });
});
