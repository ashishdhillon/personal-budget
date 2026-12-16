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

import { getDatabase, ref, runTransaction, set } from "firebase/database";

import { todayCalendarDay } from "@/lib/calendar-day";
import type {
  BudgetLedgerSavingsGoal,
  FirebaseBudgetLedgerSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";
import type { StoredUserData } from "@/lib/goal-move-with-funding";
import { closeGoal, reopenGoal, setGoalKind } from "@/services/goal-lifecycle";

type StoredGoals = Record<string, FirebaseBudgetLedgerSavingsGoal>;
type GoalsUpdater = (
  current: StoredGoals | null,
) => StoredGoals | null | undefined;

const goal: BudgetLedgerSavingsGoal = {
  id: "goal-1",
  ledgerId: "ledger-1",
  name: "Vacation",
  targetAmount: 3000,
  priority: 1,
  kind: "multi",
  purchases: [{ id: "p", amount: 400, date: "2026-03-09" }],
  closedPeriods: [],
};

function stored(
  overrides: Partial<FirebaseBudgetLedgerSavingsGoal> = {},
): StoredGoals {
  return {
    "goal-1": {
      name: "Vacation",
      targetAmount: 3000,
      priority: 1,
      kind: "multi",
      purchases: { p: { amount: 400, date: "2026-03-09" } },
      ...overrides,
    },
  };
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
});

afterEach(() => {
  vi.resetAllMocks();
});

function resolves(committed: boolean) {
  vi.mocked(runTransaction).mockResolvedValue({
    committed,
    snapshot: { exists: () => true },
  } as never);
}

describe("closeGoal", () => {
  it("records no expense", async () => {
    resolves(true);
    await closeGoal("uid-1", goal);
    expect(set).not.toHaveBeenCalled();
  });

  it("closes the goal today", async () => {
    resolves(true);
    await closeGoal("uid-1", goal);
    expect(capturedUpdater()(stored())?.["goal-1"]?.closedAt).toBe(
      todayCalendarDay(),
    );
  });

  it("drops a funded amount stored before funding was derived", async () => {
    resolves(true);
    await closeGoal("uid-1", goal);
    const legacy = { ...stored()["goal-1"], fundedAmount: 900 };
    expect(
      capturedUpdater()({ "goal-1": legacy } as StoredGoals)?.["goal-1"],
    ).not.toHaveProperty("fundedAmount");
  });
});

describe("closeGoal refused", () => {
  it("fails when the goal is no longer open", async () => {
    resolves(false);
    await expect(closeGoal("uid-1", goal)).rejects.toThrow(
      "Savings goal goal-1 is no longer open",
    );
  });
});

describe("reopenGoal", () => {
  type UserUpdater = (current: unknown) => StoredUserData | null | undefined;

  function userUpdater(): UserUpdater {
    const call = vi.mocked(runTransaction).mock.calls[0];
    if (call === undefined) throw new Error("runTransaction was not called");
    return call[1] as UserUpdater;
  }

  const singleGoal: BudgetLedgerSavingsGoal = {
    ...goal,
    kind: "single",
    closedAt: "2026-03-09",
    purchases: [
      { id: "p", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
    ],
  };

  const closedSingle: StoredUserData = {
    budgetLedgerSavingsGoals: {
      "ledger-1": stored({
        kind: "single",
        closedAt: "2026-03-09",
        purchases: {
          p: { amount: 400, date: "2026-03-09", transactionId: "tx-1" },
        },
      }),
    },
    budgetLedgerTransactions: {
      "ledger-1": {
        "tx-1": {
          type: "expense",
          date: "2026-03-09",
          amount: 400,
          description: "Airfare",
          createdAt: "2026-03-09T10:00:00.000Z",
          order: "V",
          goalId: "goal-1",
        },
      },
    },
  };

  it("runs one transaction over the user's data", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(closedSingle);
      return Promise.resolve({ committed: true } as never);
    });
    await reopenGoal("uid-1", singleGoal);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1",
    });
  });

  it("waits for the server before showing the change", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(closedSingle);
      return Promise.resolve({ committed: true } as never);
    });
    await reopenGoal("uid-1", singleGoal);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[2]).toEqual({
      applyLocally: false,
    });
  });

  it("returns the cancelled purchase", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(closedSingle);
      return Promise.resolve({ committed: true } as never);
    });
    expect(await reopenGoal("uid-1", singleGoal)).toMatchObject({
      amount: 400,
      description: "Airfare",
    });
  });

  it("opens the goal", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(closedSingle);
      return Promise.resolve({ committed: true } as never);
    });
    await reopenGoal("uid-1", singleGoal);
    const data = userUpdater()(closedSingle);
    expect(
      data?.budgetLedgerSavingsGoals?.["ledger-1"]?.["goal-1"]?.closedAt,
    ).toBeUndefined();
  });

  it("fails when the goal is no longer closed", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply({ budgetLedgerSavingsGoals: { "ledger-1": stored() } });
      return Promise.resolve({ committed: false } as never);
    });
    await expect(reopenGoal("uid-1", singleGoal)).rejects.toThrow(
      "Savings goal goal-1 can't be reopened",
    );
  });

  it("fails when a later pass finds nothing stored", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(closedSingle);
      apply(null);
      return Promise.resolve({ committed: true } as never);
    });
    await expect(reopenGoal("uid-1", singleGoal)).rejects.toThrow(
      "Savings goal goal-1 can't be reopened",
    );
  });

  it("reopens a goal with nothing to cancel among its ledger's goals alone", async () => {
    resolves(true);
    await reopenGoal("uid-1", { ...goal, closedAt: "2026-03-09" });
    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1/budgetLedgerSavingsGoals/ledger-1",
    });
  });

  it("refuses a goal stored with a purchase its copy didn't show", async () => {
    resolves(true);
    await reopenGoal("uid-1", { ...goal, closedAt: "2026-03-09" });
    const goals = capturedUpdater()(
      stored({
        kind: "single",
        closedAt: "2026-03-09",
        purchases: { p: { amount: 400, date: "2026-03-09" } },
      }),
    );
    expect(goals).toBeUndefined();
  });

  it("clears a goal's closing when there is nothing to cancel", async () => {
    resolves(true);
    await reopenGoal("uid-1", { ...goal, closedAt: "2026-03-09" });
    expect(
      capturedUpdater()(stored({ closedAt: "2026-03-09" }))?.["goal-1"]
        ?.closedAt,
    ).toBeUndefined();
  });
});

describe("setGoalKind", () => {
  it("stores the new kind", async () => {
    resolves(true);
    await setGoalKind("uid-1", { ...goal, purchases: [] }, "single");
    const goals = capturedUpdater()(stored({ purchases: undefined }));
    expect(goals?.["goal-1"]?.kind).toBe("single");
  });

  it("fails when the goal can no longer take the kind", async () => {
    resolves(false);
    await expect(setGoalKind("uid-1", goal, "single")).rejects.toThrow(
      "Savings goal goal-1 cannot become single",
    );
  });

  it("leaves the goals untouched when a goal with purchases would become single-purchase", async () => {
    resolves(false);
    await expect(setGoalKind("uid-1", goal, "single")).rejects.toThrow();
    expect(capturedUpdater()(stored())).toBeUndefined();
  });
});
