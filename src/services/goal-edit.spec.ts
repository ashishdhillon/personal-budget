import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  ref: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  push: vi.fn(),
  remove: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { push, ref, runTransaction } from "firebase/database";

import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { UnreadableLedgerError } from "@/lib/unreadable-ledger-error";
import { editSavingsGoal } from "@/services/goal-edit";

function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "bike",
    ledgerId: "from",
    name: "Bike",
    targetAmount: 800,
    priority: 1,
    kind: "multi",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

/** Runs the transaction's update on `stored` and returns what it wrote. */
function storeGoals(stored: unknown) {
  let written: unknown;
  vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
    written = apply(stored);
    return Promise.resolve({
      committed: written !== undefined,
      snapshot: { exists: () => written !== undefined && written !== null },
    } as never);
  });
  return () => written;
}

beforeEach(() => {
  vi.mocked(ref).mockImplementation(
    (_db, path) => ({ path: path ?? "" }) as never,
  );
  vi.mocked(push).mockReturnValue({ key: "new-key" } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("editSavingsGoal", () => {
  it("updates the name and target in place when the ledger is unchanged", async () => {
    const written = storeGoals({
      bike: { name: "Bike", targetAmount: 800, priority: 1, note: "kept" },
    });
    await editSavingsGoal("uid-1", makeGoal(), {
      name: "E-bike",
      targetAmount: 1500,
      ledgerId: "from",
    });
    expect(written()).toMatchObject({
      bike: { name: "E-bike", targetAmount: 1500, note: "kept" },
    });
  });

  it("writes nothing for a goal no longer stored before an in-place edit", async () => {
    const written = storeGoals({
      roof: { name: "Roof", targetAmount: 9000, priority: 1 },
    });
    await expect(
      editSavingsGoal("uid-1", makeGoal(), {
        name: "E-bike",
        targetAmount: 1500,
        ledgerId: "from",
      }),
    ).rejects.toThrow("no longer exists");
    expect(written()).toBeUndefined();
  });

  it("writes nothing for a goal deleted before an in-place edit", async () => {
    const written = storeGoals({
      bike: {
        name: "Bike",
        targetAmount: 800,
        priority: 1,
        closedAt: "2026-03-09",
        deletedAt: "2026-03-09",
      },
    });
    await expect(
      editSavingsGoal("uid-1", makeGoal(), {
        name: "E-bike",
        targetAmount: 1500,
        ledgerId: "from",
      }),
    ).rejects.toThrow("no longer exists");
    expect(written()).toBeUndefined();
  });

  const stored = {
    budgetLedgerSavingsGoals: {
      from: { bike: { name: "Bike", targetAmount: 800, priority: 1 } },
      to: { roof: { name: "Roof", targetAmount: 9000, priority: 1 } },
    },
  };
  const move = { name: "E-bike", targetAmount: 1500, ledgerId: "to" };

  it("moves the goal in one transaction over the user's data", async () => {
    storeGoals(stored);
    await editSavingsGoal("uid-1", makeGoal(), move);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1",
    });
  });

  it("waits for the server before showing the move", async () => {
    storeGoals(stored);
    await editSavingsGoal("uid-1", makeGoal(), move);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[2]).toEqual({
      applyLocally: false,
    });
  });

  it("moves the goal to the other ledger", async () => {
    const written = storeGoals(stored);
    await editSavingsGoal("uid-1", makeGoal(), move);
    expect(written()).toMatchObject({
      budgetLedgerSavingsGoals: {
        to: { bike: { name: "E-bike", targetAmount: 1500, priority: 2 } },
      },
    });
  });

  it("refuses to move a goal whose stored record has purchases", async () => {
    const written = storeGoals({
      budgetLedgerSavingsGoals: {
        from: {
          bike: {
            name: "Bike",
            targetAmount: 800,
            priority: 1,
            purchases: { p1: { amount: 50, date: "2026-03-09" } },
          },
        },
      },
    });
    await expect(editSavingsGoal("uid-1", makeGoal(), move)).rejects.toThrow(
      "has purchases",
    );
    expect(written()).toBeUndefined();
  });

  it("refuses to move a goal out of a ledger with an unreadable transaction", async () => {
    const written = storeGoals({
      ...stored,
      budgetLedgerTransactions: { from: { broken: { amount: "200" } } },
    });
    await expect(editSavingsGoal("uid-1", makeGoal(), move)).rejects.toThrow(
      UnreadableLedgerError,
    );
    expect(written()).toBeUndefined();
  });

  it("reports a goal that is gone", async () => {
    storeGoals({ budgetLedgerSavingsGoals: {} });
    await expect(editSavingsGoal("uid-1", makeGoal(), move)).rejects.toThrow(
      "no longer exists",
    );
  });

  it("reports the goal gone when a later pass finds nothing stored", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply({
        budgetLedgerSavingsGoals: {
          from: {
            bike: {
              name: "Bike",
              targetAmount: 800,
              priority: 1,
              purchases: { p1: { amount: 50, date: "2026-03-09" } },
            },
          },
        },
      });
      apply(null);
      return Promise.resolve({
        committed: true,
        snapshot: { exists: () => false },
      } as never);
    });
    await expect(editSavingsGoal("uid-1", makeGoal(), move)).rejects.toThrow(
      "no longer exists",
    );
  });
});
