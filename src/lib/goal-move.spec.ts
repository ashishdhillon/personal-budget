import { describe, expect, it } from "vitest";

import type { FirebaseBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import {
  type GoalMove,
  moveGoal,
  nextOpenPriority,
  type StoredGoalsByLedger,
} from "@/lib/goal-move";

function makeStoredGoal(
  overrides: Partial<FirebaseBudgetLedgerSavingsGoal> = {},
): FirebaseBudgetLedgerSavingsGoal {
  return {
    name: "Goal",
    targetAmount: 1000,
    priority: 1,
    ...overrides,
  };
}

function makeGoals(): StoredGoalsByLedger {
  return {
    from: {
      car: makeStoredGoal({ name: "Car", priority: 1 }),
      bike: makeStoredGoal({
        name: "Bike",
        priority: 2,
        createdAt: "2026-01-01",
        closedPeriods: {
          "2026-02-01": { closedAt: "2026-02-01", reopenedAt: "2026-03-01" },
        },
        priorSettings: { "2026-02-15": { priority: 1, targetAmount: 500 } },
      }),
      tent: makeStoredGoal({ name: "Tent", priority: 3 }),
    },
    to: {
      roof: makeStoredGoal({ name: "Roof", priority: 1 }),
      deck: makeStoredGoal({ name: "Deck", priority: 2 }),
    },
  };
}

const MOVE: GoalMove = {
  goalId: "bike",
  movedAt: "2026-05-04",
  tombstoneId: "bike-old",
  fromLedgerId: "from",
  toLedgerId: "to",
  name: "E-bike",
  targetAmount: 1500,
};

function moved(goals = makeGoals(), move = MOVE): StoredGoalsByLedger {
  const result = moveGoal(goals, move);
  if (!result.ok) throw new Error(result.reason);
  return result.goals;
}

describe("nextOpenPriority", () => {
  it("goes one past the open goals", () => {
    const goals = {
      a: makeStoredGoal({ priority: 1 }),
      b: makeStoredGoal({ priority: 2 }),
    };
    expect(nextOpenPriority(goals)).toBe(3);
  });

  it("goes past the largest open priority when earlier deletes left gaps", () => {
    const goals = {
      a: makeStoredGoal({ priority: 1 }),
      b: makeStoredGoal({ priority: 3 }),
    };
    expect(nextOpenPriority(goals)).toBe(4);
  });

  it("leaves closed goals out", () => {
    const goals = {
      a: makeStoredGoal({ priority: 1 }),
      done: makeStoredGoal({ priority: 5, closedAt: "2026-02-01" }),
    };
    expect(nextOpenPriority(goals)).toBe(2);
  });

  it("makes the first goal of an empty ledger first", () => {
    expect(nextOpenPriority({})).toBe(1);
  });
});

describe("moveGoal", () => {
  it("removes the goal from its old ledger", () => {
    expect(moved()["from"]?.["bike"]).toBeUndefined();
  });

  it("puts the goal last in the new ledger", () => {
    expect(moved()["to"]?.["bike"]?.priority).toBe(3);
  });

  it("goes after the lowest priority when the new ledger has gaps", () => {
    const goals = makeGoals();
    goals["to"] = { roof: makeStoredGoal({ priority: 4 }) };
    expect(moved(goals)["to"]?.["bike"]?.priority).toBe(5);
  });

  it("goes first in a ledger with no goals", () => {
    const goals = makeGoals();
    goals["to"] = undefined;
    expect(moved(goals)["to"]?.["bike"]?.priority).toBe(1);
  });

  it("saves the new name and target", () => {
    expect(moved()["to"]?.["bike"]).toMatchObject({
      name: "E-bike",
      targetAmount: 1500,
    });
  });

  it("starts the goal's funding in the new ledger on the day it moved", () => {
    expect(moved()["to"]?.["bike"]?.createdAt).toBe("2026-05-04");
  });

  it("drops the closed periods it had in its old ledger", () => {
    expect(moved()["to"]?.["bike"]?.closedPeriods).toBeUndefined();
  });

  it("leaves its history in its old ledger as a goal deleted on the day it moved", () => {
    expect(moved()["from"]?.["bike-old"]).toMatchObject({
      name: "Bike",
      createdAt: "2026-01-01",
      closedAt: "2026-05-04",
      deletedAt: "2026-05-04",
      movedGoalId: "bike",
    });
  });

  it("drops the settings history it had in its old ledger", () => {
    expect(moved()["to"]?.["bike"]?.priorSettings).toBeUndefined();
  });

  it("gives the goals left behind their new priorities from the day it moved", () => {
    expect(moved()["from"]?.["tent"]?.priorSettings).toEqual({
      "2026-05-04": { priority: 3, targetAmount: 1000 },
    });
  });

  it("closes up the priorities of the goals left behind", () => {
    const from = moved()["from"];
    expect([from?.["car"]?.priority, from?.["tent"]?.priority]).toEqual([1, 2]);
  });

  it("leaves the new ledger's goals as they were", () => {
    expect(moved()["to"]?.["deck"]?.priority).toBe(2);
  });

  it("closes up only the open goals left behind", () => {
    const goals = makeGoals();
    goals["from"] = {
      bike: makeStoredGoal({ priority: 2 }),
      done: makeStoredGoal({ priority: 1, closedAt: "2026-02-01" }),
      tent: makeStoredGoal({ priority: 3 }),
    };
    const from = moved(goals)["from"];
    expect([from?.["done"]?.priority, from?.["tent"]?.priority]).toEqual([
      1, 1,
    ]);
  });

  it("goes after the new ledger's open goals, ignoring closed ones", () => {
    const goals = makeGoals();
    goals["to"] = {
      roof: makeStoredGoal({ priority: 1 }),
      done: makeStoredGoal({ priority: 7, closedAt: "2026-02-01" }),
    };
    expect(moved(goals)["to"]?.["bike"]?.priority).toBe(2);
  });

  it("moves a closed goal without making it open or changing its priority", () => {
    const goals = makeGoals();
    goals["from"] = {
      bike: makeStoredGoal({ priority: 9, closedAt: "2026-02-01" }),
    };
    expect(moved(goals)["to"]?.["bike"]).toMatchObject({
      closedAt: "2026-02-01",
      priority: 9,
    });
  });

  it("keeps the goal's kind and fields the app does not know", () => {
    const goals = makeGoals();
    goals["from"] = {
      bike: { ...makeStoredGoal({ kind: "single" }), note: "kept" } as never,
    };
    expect(moved(goals)["to"]?.["bike"]).toMatchObject({
      kind: "single",
      note: "kept",
    });
  });

  it("leaves a goal it cannot read as stored", () => {
    const unreadable = { name: "Broken" } as never;
    const goals = makeGoals();
    goals["from"] = {
      bike: makeStoredGoal({ priority: 2 }),
      broken: unreadable,
      tent: makeStoredGoal({ priority: 3 }),
    };
    expect(moved(goals)["from"]?.["broken"]).toEqual({ name: "Broken" });
  });

  it("places the goal by the new ledger's readable goals only", () => {
    const goals = makeGoals();
    goals["to"] = {
      roof: makeStoredGoal({ priority: 1 }),
      broken: { name: "Broken", priority: "high" } as never,
    };
    expect(moved(goals)["to"]?.["bike"]?.priority).toBe(2);
  });

  it("refuses to move a goal with purchases", () => {
    const goals = makeGoals();
    goals["from"] = {
      bike: makeStoredGoal({
        purchases: { p1: { amount: 50, date: "2026-03-09" } },
      }),
    };
    expect(moveGoal(goals, MOVE)).toEqual({
      ok: false,
      reason: "has-purchases",
    });
  });

  it("reports a goal that is gone", () => {
    expect(moveGoal(makeGoals(), { ...MOVE, goalId: "boat" })).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("reports a goal deleted meanwhile as gone", () => {
    const goals = makeGoals();
    goals["from"] = {
      ...goals["from"],
      bike: makeStoredGoal({
        name: "Bike",
        closedAt: "2026-05-01",
        deletedAt: "2026-05-01",
      }),
    };
    expect(moveGoal(goals, MOVE)).toEqual({ ok: false, reason: "missing" });
  });
});
