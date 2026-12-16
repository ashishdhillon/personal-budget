import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  ref: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
  push: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import {
  get,
  getDatabase,
  push,
  ref,
  remove,
  set,
  update,
} from "firebase/database";

import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from "@/services/transactions";

const mockDb = { type: "mock-db" };
const mockRef = { type: "mock-ref" };

function storedRecord(date: string, order: string) {
  return {
    type: BudgetLedgerTransactionType.Expense,
    date,
    amount: 10,
    description: "Stored",
    createdAt: "2026-01-01T12:00:00.000Z",
    order,
  };
}

function mockStored(records: Record<string, unknown>) {
  vi.mocked(get).mockResolvedValue({
    exists: () => true,
    val: () => records,
  } as never);
}

function lastPayload(mock: typeof set | typeof update) {
  return vi.mocked(mock).mock.lastCall?.[1] as Record<string, unknown>;
}

beforeEach(() => {
  vi.mocked(getDatabase).mockReturnValue(mockDb as never);
  vi.mocked(ref).mockReturnValue(mockRef as never);
  vi.mocked(get).mockResolvedValue({ exists: () => false } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getTransactions", () => {
  it("returns an empty array when no data exists", async () => {
    vi.mocked(get).mockResolvedValue({ exists: () => false } as never);
    const result = await getTransactions("uid-1", "ledger-1");
    expect(result).toEqual([]);
  });

  it("returns mapped transactions when data exists", async () => {
    vi.mocked(get).mockResolvedValue({
      exists: () => true,
      val: () => ({
        "tx-1": {
          type: BudgetLedgerTransactionType.Expense,
          date: "2024-03-01",
          amount: 50,
          description: "Coffee",
          createdAt: "2026-01-01T12:00:00.000Z",
          order: "V",
        },
      }),
    } as never);

    const result = await getTransactions("uid-1", "ledger-1");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "tx-1",
      ledgerId: "ledger-1",
      type: BudgetLedgerTransactionType.Expense,
      amount: 50,
      description: "Coffee",
      createdAt: new Date("2026-01-01T12:00:00.000Z"),
      order: "V",
    });
    expect(result[0]!.date).toBe("2024-03-01");
  });
});

describe("createTransaction", () => {
  it("pushes to firebase and returns the new transaction", async () => {
    const newRef = { key: "tx-new", type: "new-ref" };
    vi.mocked(push).mockReturnValue(newRef as never);
    vi.mocked(set).mockResolvedValue(undefined);

    const date = "2024-03-01";
    const result = await createTransaction("uid-1", "ledger-1", {
      type: BudgetLedgerTransactionType.Deposit,
      date,
      amount: 1000,
      description: "Paycheck",
    });

    expect(push).toHaveBeenCalledWith(mockRef);
    expect(result.id).toBe("tx-new");
    expect(result.amount).toBe(1000);
  });

  it("stamps the time it was entered on the stored record", async () => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-15T23:04:05.678Z"),
    });
    try {
      vi.mocked(push).mockReturnValue({ key: "tx-new" } as never);
      vi.mocked(set).mockResolvedValue(undefined);
      await createTransaction("uid-1", "ledger-1", {
        type: BudgetLedgerTransactionType.Expense,
        date: "2026-12-15",
        amount: 20,
        description: "Lunch",
      });
      expect(vi.mocked(set).mock.lastCall?.[1]).toMatchObject({
        createdAt: "2026-12-15T23:04:05.678Z",
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("orders the new transaction after the rest of its day", async () => {
    mockStored({
      "tx-a": storedRecord("2026-12-15", "l"),
      "tx-b": storedRecord("2026-12-16", "z"),
    });
    vi.mocked(push).mockReturnValue({ key: "tx-new" } as never);
    vi.mocked(set).mockResolvedValue(undefined);
    await createTransaction("uid-1", "ledger-1", {
      type: BudgetLedgerTransactionType.Deposit,
      date: "2026-12-15",
      amount: 20,
      description: "Covers the overspend",
    });
    expect((lastPayload(set)["order"] as string) > "l").toBe(true);
  });

  it("throws when the new ref has no key", async () => {
    vi.mocked(push).mockReturnValue({ key: null } as never);
    await expect(
      createTransaction("uid-1", "ledger-1", {
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-03-01",
        amount: 100,
        description: "Test",
      }),
    ).rejects.toThrow("Failed to generate transaction key");
  });
});

describe("deleteTransaction", () => {
  it("calls remove on the transaction ref", async () => {
    vi.mocked(remove).mockResolvedValue(undefined);
    await deleteTransaction("uid-1", "ledger-1", "tx-1");
    expect(remove).toHaveBeenCalledWith(mockRef);
  });
});

describe("updateTransaction", () => {
  it("calls update on the transaction ref with the partial payload", async () => {
    mockStored({ "tx-1": storedRecord("2024-03-01", "V") });
    vi.mocked(update).mockResolvedValue(undefined);
    const date = "2024-03-01";
    await updateTransaction("uid-1", "ledger-1", "tx-1", {
      date,
      amount: 250,
      description: "Updated coffee",
    });
    expect(ref).toHaveBeenCalledWith(
      mockDb,
      "users/uid-1/budgetLedgerTransactions/ledger-1/tx-1",
    );
    expect(update).toHaveBeenCalledWith(mockRef, {
      date: "2024-03-01",
      amount: 250,
      description: "Updated coffee",
    });
  });

  it("does not include a type field in the update payload", async () => {
    mockStored({ "tx-1": storedRecord("2024-03-01", "V") });
    vi.mocked(update).mockResolvedValue(undefined);
    await updateTransaction("uid-1", "ledger-1", "tx-1", {
      date: "2024-03-01",
      amount: 250,
      description: "Updated coffee",
    });
    const payload = vi.mocked(update).mock.calls[0]![1] as Record<
      string,
      unknown
    >;
    expect(Object.keys(payload).sort()).toEqual([
      "amount",
      "date",
      "description",
    ]);
    expect(payload["type"]).toBeUndefined();
  });

  it("moves a transaction given a new day to the end of that day", async () => {
    mockStored({
      "tx-1": storedRecord("2024-03-01", "z"),
      "tx-2": storedRecord("2024-03-02", "l"),
    });
    vi.mocked(update).mockResolvedValue(undefined);
    await updateTransaction("uid-1", "ledger-1", "tx-1", {
      date: "2024-03-02",
      amount: 250,
      description: "Moved",
    });
    const order = lastPayload(update)["order"] as string;
    expect(order > "l").toBe(true);
  });

  it("throws instead of writing when the transaction no longer exists", async () => {
    await expect(
      updateTransaction("uid-1", "ledger-1", "tx-gone", {
        date: "2024-03-01",
        amount: 250,
        description: "Deleted elsewhere",
      }),
    ).rejects.toThrow("Transaction tx-gone not found");
  });
});

describe("updateTransaction notes", () => {
  async function updateWithNotes(notes: string | undefined) {
    vi.mocked(update).mockResolvedValue(undefined);
    mockStored({ "tx-1": storedRecord("2024-03-01", "V") });
    await updateTransaction("uid-1", "ledger-1", "tx-1", {
      date: "2024-03-01",
      amount: 250,
      description: "Airfare",
      ...(notes !== undefined ? { notes } : {}),
    });
    return vi.mocked(update).mock.calls[0]![1] as Record<string, unknown>;
  }

  it("writes trimmed notes", async () => {
    const payload = await updateWithNotes("  Booking ref QX4T7B  ");
    expect(payload["notes"]).toBe("Booking ref QX4T7B");
  });

  it("removes the notes when they are cleared", async () => {
    const payload = await updateWithNotes("   ");
    expect(payload["notes"]).toBeNull();
  });

  it("leaves the notes alone when none are given", async () => {
    const payload = await updateWithNotes(undefined);
    expect("notes" in payload).toBe(false);
  });
});
