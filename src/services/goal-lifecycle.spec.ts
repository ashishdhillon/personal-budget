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
  it("fails when the goal is no longer closed", async () => {
    resolves(false);
    await expect(reopenGoal("uid-1", goal)).rejects.toThrow(
      "Savings goal goal-1 is no longer closed",
    );
  });

  it("clears the goal's closing day", async () => {
    resolves(true);
    await reopenGoal("uid-1", goal);
    const goals = capturedUpdater()(stored({ closedAt: "2026-04-01" }));
    expect(goals?.["goal-1"]?.closedAt).toBeUndefined();
  });

  it("stores the days it was closed as a closed period", async () => {
    resolves(true);
    await reopenGoal("uid-1", goal);
    const goals = capturedUpdater()(stored({ closedAt: "2026-04-01" }));
    expect(goals?.["goal-1"]?.closedPeriods).toEqual({
      "2026-04-01": { closedAt: "2026-04-01", reopenedAt: todayCalendarDay() },
    });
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
