import { describe, expect, it } from "vitest";

import {
  type GoalMoveWithFunding,
  moveGoalWithFunding,
} from "@/lib/goal-move-with-funding";
import type { StoredUserData } from "@/lib/user-data";

const MOVE: GoalMoveWithFunding = {
  goalId: "bike",
  movedAt: "2026-05-04",
  tombstoneId: "bike-old",
  transferOutId: "tx-out",
  transferInId: "tx-in",
  now: new Date("2026-05-04T12:00:00.000Z"),
  fromLedgerId: "from",
  toLedgerId: "to",
  name: "E-bike",
  targetAmount: 1500,
};

function deposit(date: string, amount: number) {
  return {
    type: "deposit",
    date,
    amount,
    description: "Paycheck",
    createdAt: `${date}T12:00:00.000Z`,
    order: "V",
  };
}

function userData(
  fromTransactions: Record<string, unknown> = {},
): StoredUserData {
  return {
    budgetLedgerSavingsGoals: {
      from: {
        bike: {
          name: "Bike",
          targetAmount: 800,
          priority: 1,
          createdAt: "2026-01-01",
        },
      },
      to: { roof: { name: "Roof", targetAmount: 9000, priority: 1 } },
    },
    budgetLedgerTransactions: { from: fromTransactions },
  };
}

function moved(data: StoredUserData) {
  const result = moveGoalWithFunding(data, MOVE);
  if (!result.ok) throw new Error(result.reason);
  return result.data;
}

describe("moveGoalWithFunding", () => {
  it("moves the goal's funding out of its old ledger", () => {
    const data = moved(userData({ pay: deposit("2026-01-05", 300) }));
    expect(data.budgetLedgerTransactions?.["from"]?.["tx-out"]).toMatchObject({
      type: "expense",
      amount: 300,
      goalId: "bike-old",
      transferId: "bike-old",
      date: "2026-05-04",
    });
  });

  it("brings the goal's funding in to its new ledger", () => {
    const data = moved(userData({ pay: deposit("2026-01-05", 300) }));
    expect(data.budgetLedgerTransactions?.["to"]?.["tx-in"]).toMatchObject({
      type: "deposit",
      amount: 300,
      goalId: "bike",
      transferId: "bike-old",
      date: "2026-05-04",
    });
  });

  it("leaves a deposit dated after the move behind", () => {
    const data = moved(
      userData({
        pay: deposit("2026-01-05", 300),
        later: deposit("2026-06-01", 200),
      }),
    );
    expect(data.budgetLedgerTransactions?.["to"]?.["tx-in"]).toMatchObject({
      amount: 300,
    });
  });

  it("writes no transfer for a goal with no funding", () => {
    const data = moved(userData());
    expect(data.budgetLedgerTransactions?.["to"]).toBeUndefined();
  });

  it("moves the goal itself", () => {
    const data = moved(userData());
    expect(data.budgetLedgerSavingsGoals?.["to"]?.["bike"]).toMatchObject({
      name: "E-bike",
      createdAt: "2026-05-04",
    });
  });

  it("writes nothing for a goal with purchases", () => {
    const data = userData({ pay: deposit("2026-01-05", 300) });
    const bike = data.budgetLedgerSavingsGoals?.["from"]?.["bike"];
    if (bike === undefined) throw new Error("No bike");
    bike.purchases = { p1: { amount: 50, date: "2026-03-09" } };
    expect(moveGoalWithFunding(data, MOVE)).toEqual({
      ok: false,
      reason: "has-purchases",
    });
  });
});
