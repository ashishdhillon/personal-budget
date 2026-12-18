import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  getTransaction,
  listAllTransactions,
  listTransactions,
} from "@/server/data/transactions";
import { collectUnreadableRecords } from "@/server/unreadable-records-scope";

const child = vi.fn();
const get = vi.fn();
const ref = vi.fn();

const refObject = { child, get };

beforeEach(() => {
  child.mockReturnValue(refObject);
  ref.mockReturnValue(refObject);
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listAllTransactions", () => {
  const storedDeposit = {
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-01-15",
    amount: 250,
    description: "Paycheck",
    createdAt: "2026-01-01T12:00:00.000Z",
    order: "V",
  };

  it("reads every ledger's transactions in one query", async () => {
    get.mockResolvedValue({ exists: () => false });
    await listAllTransactions("uid-1");
    expect(ref).toHaveBeenCalledWith("users/uid-1/budgetLedgerTransactions");
  });

  it("returns an empty array when the user has no transactions", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await listAllTransactions("uid-1")).toEqual([]);
  });

  it("tags each transaction with the ledger it is stored under", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "ledger-a": { "tx-a": storedDeposit },
        "ledger-b": { "tx-b": storedDeposit },
      }),
    });
    const result = await listAllTransactions("uid-1");
    expect(result.map((tx) => [tx.ledgerId, tx.id])).toEqual([
      ["ledger-a", "tx-a"],
      ["ledger-b", "tx-b"],
    ]);
  });

  it("skips ledger nodes that are not objects", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ "ledger-a": { "tx-a": storedDeposit }, "ledger-b": 7 }),
    });
    const result = await listAllTransactions("uid-1");
    expect(result.map((tx) => tx.id)).toEqual(["tx-a"]);
  });
});

describe("listTransactions", () => {
  it("scopes the query to the caller's ledger subtree", async () => {
    get.mockResolvedValue({ exists: () => false });
    await listTransactions("uid-1", "ledger-a");
    expect(ref).toHaveBeenCalledWith(
      "users/uid-1/budgetLedgerTransactions/ledger-a",
    );
  });

  it("returns an empty array when the ledger has no transactions", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await listTransactions("uid-1", "ledger-a")).toEqual([]);
  });

  it("maps stored transactions to domain transactions", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "tx-a": {
          type: BudgetLedgerTransactionType.Deposit,
          date: "2026-01-15",
          amount: 250,
          description: "Paycheck",
          createdAt: "2026-01-01T12:00:00.000Z",
          order: "V",
        },
      }),
    });
    expect(await listTransactions("uid-1", "ledger-a")).toEqual([
      {
        id: "tx-a",
        ledgerId: "ledger-a",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2026-01-15",
        amount: 250,
        description: "Paycheck",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        order: "V",
      },
    ]);
  });

  it("skips malformed records without failing the entire list", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "tx-good": {
          type: BudgetLedgerTransactionType.Expense,
          date: "2026-01-16",
          amount: 40,
          description: "Groceries",
          createdAt: "2026-01-01T12:00:00.000Z",
          order: "V",
        },
        "tx-bad": { invalid: true },
      }),
    });
    const result = await listTransactions("uid-1", "ledger-a");
    expect(result.map((tx) => tx.id)).toEqual(["tx-good"]);
  });
});

describe("getTransaction", () => {
  it("returns undefined for a record that can't be read", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    expect(await getTransaction("uid-1", "ledger-a", "tx-a")).toBeUndefined();
  });

  it("names a record that can't be read in the request", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    const { keys } = await collectUnreadableRecords("uid-1", () =>
      getTransaction("uid-1", "ledger-a", "tx-a"),
    );
    expect([...keys]).toEqual(["tx-a"]);
  });

  it("returns undefined when the transaction does not exist", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(
      await getTransaction("uid-1", "ledger-a", "missing"),
    ).toBeUndefined();
    expect(child).toHaveBeenCalledWith("missing");
  });

  it("maps the stored transaction when it exists", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        type: BudgetLedgerTransactionType.Expense,
        date: "2026-02-01",
        amount: 12.5,
        description: "Coffee",
        createdAt: "2026-01-01T12:00:00.000Z",
        order: "V",
      }),
    });
    expect(await getTransaction("uid-1", "ledger-a", "tx-a")).toEqual({
      id: "tx-a",
      ledgerId: "ledger-a",
      type: BudgetLedgerTransactionType.Expense,
      date: "2026-02-01",
      amount: 12.5,
      description: "Coffee",
      createdAt: new Date("2026-01-01T12:00:00.000Z"),
      order: "V",
    });
  });
});
