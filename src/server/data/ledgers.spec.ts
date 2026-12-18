import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  createLedger,
  deleteLedger,
  getLedger,
  getLedgerBalance,
  type LedgerSummary,
  listLedgers,
  updateLedger,
} from "@/server/data/ledgers";
import { collectUnreadableRecords } from "@/server/unreadable-records-scope";

const child = vi.fn();
const get = vi.fn();
const set = vi.fn();
const update = vi.fn();
const push = vi.fn();
const pushedSet = vi.fn();
const ref = vi.fn();

const refObject = { child, get, set, update, push };

beforeEach(() => {
  child.mockReturnValue(refObject);
  ref.mockReturnValue(refObject);
  push.mockReturnValue({ key: "generated-id", set: pushedSet });
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listLedgers", () => {
  const ledgersGet = vi.fn();
  const transactionsGet = vi.fn();

  beforeEach(() => {
    ledgersGet.mockResolvedValue({ exists: () => false });
    transactionsGet.mockResolvedValue({ exists: () => false });
    child.mockImplementation((path: string) =>
      path === "budgetLedgers" ? { get: ledgersGet } : refObject,
    );
    ref.mockImplementation((path: string) =>
      path.endsWith("/budgetLedgerTransactions")
        ? { get: transactionsGet }
        : refObject,
    );
  });

  function storeLedgers(data: Record<string, unknown>) {
    ledgersGet.mockResolvedValue({ exists: () => true, val: () => data });
  }

  it("scopes the query to the caller's user subtree", async () => {
    await listLedgers("uid-1");
    expect(ref).toHaveBeenCalledWith("users/uid-1");
    expect(child).toHaveBeenCalledWith("budgetLedgers");
  });

  it("returns an empty array when the user has no ledgers", async () => {
    expect(await listLedgers("uid-1")).toEqual([]);
  });

  it("maps stored ledgers to domain ledgers", async () => {
    storeLedgers({ "ledger-a": { name: "Groceries", cashCap: 300 } });
    const [ledger] = await listLedgers("uid-1");
    expect([ledger?.id, ledger?.name, ledger?.cashCap]).toEqual([
      "ledger-a",
      "Groceries",
      300,
    ]);
  });

  it("skips malformed records without failing the entire list", async () => {
    storeLedgers({
      "ledger-good": { name: "Groceries", cashCap: 300 },
      "ledger-bad": { invalid: true },
    });
    expect((await listLedgers("uid-1")).map((ledger) => ledger.id)).toEqual([
      "ledger-good",
    ]);
  });

  function storeTransactions(data: Record<string, Record<string, unknown>>) {
    transactionsGet.mockResolvedValue({ exists: () => true, val: () => data });
  }

  function balances(ledger: LedgerSummary | undefined) {
    return [ledger?.cashBalance, ledger?.investmentBalance];
  }

  const deposit = (amount: number) => ({
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-12-01",
    amount,
    description: "Paycheck",
    createdAt: "2026-01-01T12:00:00.000Z",
    order: "V",
  });

  it("overflows a capped ledger's deposits past the cap into investment", async () => {
    storeLedgers({ "ledger-a": { name: "Groceries", cashCap: 300 } });
    storeTransactions({ "ledger-a": { "tx-a": deposit(500) } });
    const [ledger] = await listLedgers("uid-1");
    expect(balances(ledger)).toEqual([300, 200]);
  });

  it("keeps an uncapped ledger's deposits net of expenses in cash", async () => {
    storeLedgers({ "ledger-b": { name: "Rent", cashCap: null } });
    storeTransactions({
      "ledger-b": {
        "tx-a": deposit(800),
        "tx-b": {
          type: BudgetLedgerTransactionType.Expense,
          date: "2026-12-02",
          amount: 150,
          description: "Plumber",
          createdAt: "2026-01-01T12:00:00.000Z",
          order: "V",
        },
      },
    });
    const [ledger] = await listLedgers("uid-1");
    expect(balances(ledger)).toEqual([650, 0]);
  });

  it("gives each ledger only its own transactions' balance", async () => {
    storeLedgers({
      "ledger-a": { name: "Groceries", cashCap: null },
      "ledger-b": { name: "Rent", cashCap: null },
    });
    storeTransactions({ "ledger-a": { "tx-a": deposit(500) } });
    const result = await listLedgers("uid-1");
    expect(result.map(balances)).toEqual([
      [500, 0],
      [0, 0],
    ]);
  });

  it("attaches each ledger's latest transaction as lastActivity", async () => {
    storeLedgers({ "ledger-a": { name: "Groceries", cashCap: 300 } });
    transactionsGet.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "ledger-a": {
          "tx-a": {
            type: BudgetLedgerTransactionType.Expense,
            date: "2026-12-03",
            amount: 42,
            description: "Groceries",
            createdAt: "2026-01-01T12:00:00.000Z",
            order: "V",
          },
        },
      }),
    });
    const [ledger] = await listLedgers("uid-1");
    expect(ledger?.lastActivity).toEqual({
      date: "2026-12-03",
      amount: -42,
    });
  });
});

describe("getLedger", () => {
  it("returns undefined for a record that can't be read", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    expect(await getLedger("uid-1", "ledger-a")).toBeUndefined();
  });

  it("names a record that can't be read in the request", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    const { keys } = await collectUnreadableRecords("uid-1", () =>
      getLedger("uid-1", "ledger-a"),
    );
    expect([...keys]).toEqual(["ledger-a"]);
  });

  it("returns undefined when the ledger does not exist", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await getLedger("uid-1", "missing")).toBeUndefined();
  });

  it("maps the stored ledger when it exists", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ name: "Rent", cashCap: null }),
    });
    expect(await getLedger("uid-1", "ledger-a")).toEqual({
      id: "ledger-a",
      name: "Rent",
      cashCap: undefined,
    });
  });
});

describe("getLedgerBalance", () => {
  it("returns undefined when the ledger does not exist", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await getLedgerBalance("uid-1", "missing")).toBeUndefined();
  });

  it("splits deposits across cash and investment using the cash cap", async () => {
    get
      .mockResolvedValueOnce({
        exists: () => true,
        val: () => ({ name: "Savings", cashCap: 300 }),
      })
      .mockResolvedValueOnce({
        exists: () => true,
        val: () => ({
          "tx-a": {
            type: BudgetLedgerTransactionType.Deposit,
            date: "2026-01-15",
            amount: 500,
            description: "Paycheck",
            createdAt: "2026-01-01T12:00:00.000Z",
            order: "V",
          },
        }),
      });
    expect(await getLedgerBalance("uid-1", "ledger-a")).toEqual({
      id: "ledger-a",
      name: "Savings",
      cashCap: 300,
      cashBalance: 300,
      investmentBalance: 200,
    });
  });
});

describe("createLedger", () => {
  it("writes the converted ledger under the user's subtree", async () => {
    await createLedger("uid-1", { name: "Rent", cashCap: 100 });
    expect(ref).toHaveBeenCalledWith("users/uid-1");
    expect(pushedSet).toHaveBeenCalledWith({ name: "Rent", cashCap: 100 });
  });

  it("returns the created ledger with the generated id", async () => {
    const result = await createLedger("uid-1", { name: "Rent" });
    expect(result).toEqual({
      id: "generated-id",
      name: "Rent",
      cashCap: undefined,
    });
  });
});

describe("updateLedger", () => {
  function storeLedger(data: Record<string, unknown>) {
    get.mockResolvedValue({ exists: () => true, val: () => data });
  }

  it("writes only the provided fields", async () => {
    await updateLedger("uid-1", "ledger-a", { name: "New" });
    expect(child).toHaveBeenCalledWith("budgetLedgers/ledger-a");
    expect(update).toHaveBeenCalledWith({ name: "New" });
  });

  it("records the replaced cap under the day of the change", async () => {
    storeLedger({ name: "Savings", cashCap: 200 });
    await updateLedger("uid-1", "ledger-a", {
      cashCap: 500,
      changedOn: "2026-03-05",
    });
    expect(update).toHaveBeenCalledWith({
      cashCap: 500,
      "priorSettings/2026-03-05": { cashCap: 200 },
    });
  });

  it("refuses to change the cap of a ledger it can't read", async () => {
    storeLedger({ name: 7, cashCap: 200 });
    await expect(
      updateLedger("uid-1", "ledger-a", {
        cashCap: 500,
        changedOn: "2026-03-05",
      }),
    ).rejects.toThrow("can't be read");
    expect(update).not.toHaveBeenCalled();
  });

  it("records a removed cap's predecessor and clears the cap with null", async () => {
    storeLedger({ name: "Savings", cashCap: 200 });
    await updateLedger("uid-1", "ledger-a", {
      cashCap: null,
      changedOn: "2026-03-05",
    });
    expect(update).toHaveBeenCalledWith({
      cashCap: null,
      "priorSettings/2026-03-05": { cashCap: 200 },
    });
  });

  it("records an added cap's predecessor as no cap", async () => {
    storeLedger({ name: "Savings" });
    await updateLedger("uid-1", "ledger-a", {
      cashCap: 500,
      changedOn: "2026-03-05",
    });
    expect(update).toHaveBeenCalledWith({
      cashCap: 500,
      "priorSettings/2026-03-05": { cashCap: false },
    });
  });

  it("records nothing when the cap is unchanged", async () => {
    storeLedger({ name: "Savings", cashCap: 200 });
    await updateLedger("uid-1", "ledger-a", {
      name: "Renamed",
      cashCap: 200,
      changedOn: "2026-03-05",
    });
    expect(update).toHaveBeenCalledWith({ name: "Renamed", cashCap: 200 });
  });

  it("keeps the cap from before the day's first change", async () => {
    storeLedger({
      name: "Savings",
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: 200 } },
    });
    await updateLedger("uid-1", "ledger-a", {
      cashCap: 800,
      changedOn: "2026-03-05",
    });
    expect(update).toHaveBeenCalledWith({
      cashCap: 800,
      "priorSettings/2026-03-05": { cashCap: 200 },
    });
  });

  it("records a change dated before a recorded one under that change", async () => {
    storeLedger({
      name: "Savings",
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: 200 } },
    });
    await updateLedger("uid-1", "ledger-a", {
      cashCap: 800,
      changedOn: "2026-03-04",
    });
    expect(update).toHaveBeenCalledWith({
      cashCap: 800,
      "priorSettings/2026-03-05": { cashCap: 200 },
    });
  });

  it("refuses a cap change without the day it is made", async () => {
    await expect(
      updateLedger("uid-1", "ledger-a", { cashCap: 500 }),
    ).rejects.toThrow("changedOn");
  });
});

describe("deleteLedger", () => {
  it("fans out the delete across the ledger's related paths", async () => {
    await deleteLedger("uid-1", "ledger-a");
    expect(update).toHaveBeenCalledWith({
      "budgetLedgers/ledger-a": null,
      "budgetLedgerTransactions/ledger-a": null,
      "budgetLedgerSavingsGoals/ledger-a": null,
    });
  });
});
