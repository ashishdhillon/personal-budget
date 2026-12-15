import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  push: vi.fn(),
  ref: vi.fn(),
  remove: vi.fn(),
  runTransaction: vi.fn(),
  set: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import {
  getDatabase,
  push,
  ref,
  remove,
  runTransaction,
  set,
} from "firebase/database";

import type {
  BudgetLedgerSavingsGoal,
  FirebaseBudgetLedgerSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";

import { purchaseGoal } from "../goal-purchase";

type GoalUpdater = (
  current: FirebaseBudgetLedgerSavingsGoal | null,
) => FirebaseBudgetLedgerSavingsGoal | null | undefined;

function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Trip to Lisbon",
    targetAmount: 3000,
    fundedAmount: 1200,
    priority: 1,
    purchases: [],
    ...overrides,
  };
}

const storedGoal: FirebaseBudgetLedgerSavingsGoal = {
  name: "Trip to Lisbon",
  targetAmount: 3000,
  fundedAmount: 1200,
  priority: 1,
  purchases: { "purchase-old": { amount: 100, date: "2026-01-02" } },
};

function committed(exists: boolean) {
  return { committed: true, snapshot: { exists: () => exists } } as never;
}

async function recordPartialPurchase(): Promise<void> {
  await purchaseGoal("uid-1", makeGoal(), {
    amount: 640,
    date: new Date(2026, 2, 9),
    description: "Airfare",
    isFinalPurchase: false,
  });
}

function capturedUpdater(): GoalUpdater {
  const call = vi.mocked(runTransaction).mock.calls[0];
  if (call === undefined) throw new Error("runTransaction was not called");
  return call[1] as GoalUpdater;
}

beforeEach(() => {
  vi.mocked(getDatabase).mockReturnValue({ type: "mock-db" } as never);
  vi.mocked(ref).mockImplementation(
    (_db, path) => ({ path: path ?? "" }) as never,
  );
  vi.mocked(push)
    .mockReturnValueOnce({ key: "txn-new" } as never)
    .mockReturnValueOnce({ key: "purchase-new" } as never);
  vi.mocked(set).mockResolvedValue(undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("purchaseGoal (not the final purchase)", () => {
  it("adds the purchase, linked to its expense, to the goal", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPartialPurchase();

    expect(capturedUpdater()(storedGoal)?.purchases?.["purchase-new"]).toEqual({
      amount: 640,
      date: "2026-03-09",
      transactionId: "txn-new",
    });
  });

  it("keeps the goal's earlier purchases", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPartialPurchase();

    expect(capturedUpdater()(storedGoal)?.purchases?.["purchase-old"]).toEqual({
      amount: 100,
      date: "2026-01-02",
    });
  });

  it("updates the goal rather than deleting it", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPartialPurchase();

    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1/budgetLedgerSavingsGoals/ledger-1/goal-1",
    });
  });

  it("writes trimmed notes on the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await purchaseGoal("uid-1", makeGoal(), {
      amount: 640,
      date: new Date(2026, 2, 9),
      description: "Airfare",
      isFinalPurchase: false,
      notes: "  Booking ref QX4T7B  ",
    });

    const payload = vi.mocked(set).mock.calls[0]?.[1] as { notes?: string };
    expect(payload.notes).toBe("Booking ref QX4T7B");
  });

  it("leaves blank notes off the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await purchaseGoal("uid-1", makeGoal(), {
      amount: 640,
      date: new Date(2026, 2, 9),
      description: "Airfare",
      isFinalPurchase: false,
      notes: "   ",
    });

    const payload = vi.mocked(set).mock.calls[0]?.[1] as object;
    expect("notes" in payload).toBe(false);
  });

  it("names the goal on the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPartialPurchase();

    const payload = vi.mocked(set).mock.calls[0]?.[1] as { goalId?: string };
    expect(payload.goalId).toBe("goal-1");
  });

  it("removes the expense again when the goal no longer exists", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(false));
    vi.mocked(remove).mockResolvedValue(undefined);

    await expect(recordPartialPurchase()).rejects.toThrow(
      "Savings goal goal-1 no longer exists",
    );
    expect(remove).toHaveBeenCalledWith({
      path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-new",
    });
  });

  it("writes back a null goal so Firebase retries with the stored one", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPartialPurchase();

    expect(capturedUpdater()(null)).toBeNull();
  });
});
