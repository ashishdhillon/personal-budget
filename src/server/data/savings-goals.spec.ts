import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("@/server/data/transactions", () => ({
  listTransactions: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  getFundedSavingsGoal,
  getSavingsGoal,
  listFundedSavingsGoals,
  listSavingsGoals,
} from "@/server/data/savings-goals";
import { listTransactions } from "@/server/data/transactions";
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

describe("listSavingsGoals", () => {
  it("scopes the query to the caller's ledger subtree", async () => {
    get.mockResolvedValue({ exists: () => false });
    await listSavingsGoals("uid-1", "ledger-a");
    expect(ref).toHaveBeenCalledWith(
      "users/uid-1/budgetLedgerSavingsGoals/ledger-a",
    );
  });

  it("returns an empty array when the ledger has no savings goals", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await listSavingsGoals("uid-1", "ledger-a")).toEqual([]);
  });

  it("maps stored savings goals to domain savings goals", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "goal-a": {
          name: "New laptop",
          targetAmount: 2000,
          priority: 1,
        },
      }),
    });
    expect(await listSavingsGoals("uid-1", "ledger-a")).toEqual([
      {
        id: "goal-a",
        ledgerId: "ledger-a",
        name: "New laptop",
        targetAmount: 2000,
        priority: 1,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
    ]);
  });

  it("skips malformed records without failing the entire list", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "goal-good": {
          name: "Vacation",
          targetAmount: 3000,
          priority: 2,
        },
        "goal-bad": { invalid: true },
      }),
    });
    const result = await listSavingsGoals("uid-1", "ledger-a");
    expect(result.map((goal) => goal.id)).toEqual(["goal-good"]);
  });
});

describe("getSavingsGoal", () => {
  it("returns undefined for a record that can't be read", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    expect(await getSavingsGoal("uid-1", "ledger-a", "goal-a")).toBeUndefined();
  });

  it("names a record that can't be read in the request", async () => {
    get.mockResolvedValue({ exists: () => true, val: () => ({ bad: true }) });
    const { keys } = await collectUnreadableRecords("uid-1", () =>
      getSavingsGoal("uid-1", "ledger-a", "goal-a"),
    );
    expect([...keys]).toEqual(["goal-a"]);
  });

  it("returns undefined when the savings goal does not exist", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(
      await getSavingsGoal("uid-1", "ledger-a", "missing"),
    ).toBeUndefined();
    expect(child).toHaveBeenCalledWith("missing");
  });

  it("maps the stored savings goal when it exists", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        name: "Emergency buffer",
        targetAmount: 5000,
        priority: 3,
      }),
    });
    expect(await getSavingsGoal("uid-1", "ledger-a", "goal-a")).toEqual({
      id: "goal-a",
      ledgerId: "ledger-a",
      name: "Emergency buffer",
      targetAmount: 5000,
      priority: 3,
      kind: "single",
      purchases: [],
      closedPeriods: [],
    });
  });
});

describe("listFundedSavingsGoals", () => {
  beforeEach(() => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "goal-a": { name: "Laptop", targetAmount: 2000, priority: 1 },
        "goal-b": { name: "Desk", targetAmount: 2000, priority: 2 },
      }),
    });
    vi.mocked(listTransactions).mockResolvedValue([
      {
        id: "tx-1",
        ledgerId: "ledger-a",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2026-01-05",
        amount: 300,
        description: "Pay",
        createdAt: new Date("2026-01-05T12:00:00.000Z"),
        order: "V",
      },
    ]);
  });

  it("derives each goal's funding from the ledger's transactions", async () => {
    const goals = await listFundedSavingsGoals("uid-1", "ledger-a");
    expect(goals.map((goal) => goal.fundedAmount)).toEqual([200, 100]);
  });

  it("reads the ledger's transactions for the caller", async () => {
    await listFundedSavingsGoals("uid-1", "ledger-a");
    expect(listTransactions).toHaveBeenCalledWith("uid-1", "ledger-a");
  });

  it("funds one goal alongside its siblings", async () => {
    const goal = await getFundedSavingsGoal("uid-1", "ledger-a", "goal-b");
    expect(goal?.fundedAmount).toBe(100);
  });
});
