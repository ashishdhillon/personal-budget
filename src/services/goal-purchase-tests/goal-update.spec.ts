import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  get: vi.fn(() => Promise.resolve({ exists: () => false })),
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
import { purchaseGoal } from "@/services/goal-purchase";

type StoredGoals = Record<string, FirebaseBudgetLedgerSavingsGoal>;
type GoalsUpdater = (
  current: StoredGoals | null,
) => StoredGoals | null | undefined;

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
    kind: "multi",
    purchases: [],
    ...overrides,
  };
}

function storedGoals(
  overrides: Partial<FirebaseBudgetLedgerSavingsGoal> = {},
): StoredGoals {
  return {
    "goal-1": {
      name: "Trip to Lisbon",
      targetAmount: 3000,
      fundedAmount: 1200,
      priority: 1,
      kind: "multi",
      purchases: { "purchase-old": { amount: 100, date: "2026-01-02" } },
      ...overrides,
    },
    "goal-2": {
      name: "Buffer",
      targetAmount: 9000,
      fundedAmount: 0,
      priority: 2,
      kind: "single",
    },
  };
}

function committed(exists: boolean) {
  return { committed: true, snapshot: { exists: () => exists } } as never;
}

async function recordPurchase(): Promise<void> {
  await purchaseGoal("uid-1", makeGoal(), {
    amount: 640,
    date: "2026-03-09",
    description: "Airfare",
  });
}

function capturedUpdater(): GoalsUpdater {
  const call = vi.mocked(runTransaction).mock.calls[0];
  if (call === undefined) throw new Error("runTransaction was not called");
  return call[1] as GoalsUpdater;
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

describe("purchaseGoal on a multi-purchase goal", () => {
  it("adds the purchase, linked to its expense, to the goal", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const goals = capturedUpdater()(storedGoals());
    expect(goals?.["goal-1"]?.purchases?.["purchase-new"]).toEqual({
      amount: 640,
      date: "2026-03-09",
      transactionId: "txn-new",
    });
  });

  it("keeps the goal's earlier purchases", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const goals = capturedUpdater()(storedGoals());
    expect(goals?.["goal-1"]?.purchases?.["purchase-old"]).toEqual({
      amount: 100,
      date: "2026-01-02",
    });
  });

  it("keeps the goal open", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const goals = capturedUpdater()(storedGoals());
    expect(goals?.["goal-1"]?.closedAt).toBeUndefined();
  });

  it("updates the ledger's goals together", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1/budgetLedgerSavingsGoals/ledger-1",
    });
  });

  it("writes trimmed notes on the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await purchaseGoal("uid-1", makeGoal(), {
      amount: 640,
      date: "2026-03-09",
      description: "Airfare",
      notes: "  Booking ref QX4T7B  ",
    });

    const payload = vi.mocked(set).mock.calls[0]?.[1] as { notes?: string };
    expect(payload.notes).toBe("Booking ref QX4T7B");
  });

  it("leaves blank notes off the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await purchaseGoal("uid-1", makeGoal(), {
      amount: 640,
      date: "2026-03-09",
      description: "Airfare",
      notes: "   ",
    });

    const payload = vi.mocked(set).mock.calls[0]?.[1] as object;
    expect("notes" in payload).toBe(false);
  });

  it("names the goal on the expense", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const payload = vi.mocked(set).mock.calls[0]?.[1] as { goalId?: string };
    expect(payload.goalId).toBe("goal-1");
  });

  it("writes back null goals so Firebase retries with the stored ones", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    expect(capturedUpdater()(null)).toBeNull();
  });
});

describe("purchaseGoal on a single-purchase goal", () => {
  it("closes the goal on the day of the purchase", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const goals = capturedUpdater()(storedGoals({ kind: "single" }));
    expect(goals?.["goal-1"]?.closedAt).toBe("2026-03-09");
  });

  it("keeps the purchase on the closed goal", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    const goals = capturedUpdater()(storedGoals({ kind: "single" }));
    expect(goals?.["goal-1"]?.purchases?.["purchase-new"]?.amount).toBe(640);
  });

  it("gives its unspent funding to the ledger's other open goals", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    // $1,200 funded, $740 spent: $460 goes to the only other open goal.
    const goals = capturedUpdater()(storedGoals({ kind: "single" }));
    expect(goals?.["goal-2"]?.fundedAmount).toBe(460);
  });
});

describe("purchaseGoal on a goal that cannot take it", () => {
  it("declines to change a goal that has closed", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(true));

    await recordPurchase();

    expect(
      capturedUpdater()(storedGoals({ closedAt: "2026-03-01" })),
    ).toBeUndefined();
  });

  it("removes the expense again when the goal was not updated", async () => {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: false,
      snapshot: { exists: () => true },
    } as never);
    vi.mocked(remove).mockResolvedValue(undefined);

    await expect(recordPurchase()).rejects.toThrow(
      "Savings goal goal-1 is no longer open",
    );
    expect(remove).toHaveBeenCalledWith({
      path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-new",
    });
  });

  it("removes the expense again when the ledger has no goals", async () => {
    vi.mocked(runTransaction).mockResolvedValue(committed(false));
    vi.mocked(remove).mockResolvedValue(undefined);

    await expect(recordPurchase()).rejects.toThrow(
      "Savings goal goal-1 is no longer open",
    );
  });
});
