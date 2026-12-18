import { describe, expect, it } from "vitest";

import { firebaseToBudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { firebaseToBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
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

describe("moveGoalWithFunding — a ledger with a record it can't read", () => {
  const refused = { ok: false, reason: "unreadable-ledger" };

  it("refuses when a transaction in the old ledger can't be read", () => {
    const data = userData({
      broken: { ...deposit("2026-01-06", 200), amount: "200" },
      pay: deposit("2026-01-05", 300),
    });
    expect(moveGoalWithFunding(data, MOVE)).toEqual(refused);
  });

  it("refuses when the unreadable transaction is dated after the move", () => {
    const data = userData({
      broken: { ...deposit("2026-06-01", 200), amount: "200" },
      pay: deposit("2026-01-05", 300),
    });
    expect(moveGoalWithFunding(data, MOVE)).toEqual(refused);
  });

  it("refuses when another goal in the old ledger can't be read", () => {
    const data = userData({ pay: deposit("2026-01-05", 300) });
    data.budgetLedgerSavingsGoals = {
      ...data.budgetLedgerSavingsGoals,
      from: {
        ...data.budgetLedgerSavingsGoals?.["from"],
        broken: { name: "Broken" } as never,
      },
    };
    expect(moveGoalWithFunding(data, MOVE)).toEqual(refused);
  });

  it("still moves when only the new ledger has one", () => {
    const data = userData({ pay: deposit("2026-01-05", 300) });
    data.budgetLedgerTransactions = {
      ...data.budgetLedgerTransactions,
      to: { broken: { amount: "200" } },
    };
    expect(moveGoalWithFunding(data, MOVE).ok).toBe(true);
  });
});

describe("moveGoalWithFunding — a goal moved away and back", () => {
  /** Moves the bike between the ledgers on the move day, `n`th time. */
  function moveAgain(
    data: StoredUserData,
    n: number,
    from: string,
    to: string,
  ): StoredUserData {
    const result = moveGoalWithFunding(data, {
      ...MOVE,
      fromLedgerId: from,
      toLedgerId: to,
      tombstoneId: `bike-old-${n.toString()}`,
      transferOutId: `tx-out-${n.toString()}`,
      transferInId: `tx-in-${n.toString()}`,
    });
    if (!result.ok) throw new Error(result.reason);
    return result.data;
  }

  function replay(data: StoredUserData, ledgerId: string) {
    const goals = parseCollection(
      `budgetLedgerSavingsGoals/${ledgerId}`,
      data.budgetLedgerSavingsGoals?.[ledgerId],
      (id, entry) => firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
    );
    const transactions = parseCollection(
      `budgetLedgerTransactions/${ledgerId}`,
      data.budgetLedgerTransactions?.[ledgerId],
      (id, entry) => firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
    );
    return computeLedgerGoalFunding(goals, transactions);
  }

  function funding(
    data: StoredUserData,
    ledgerId: string,
    goalId = "bike",
  ): number {
    return replay(data, ledgerId).funded[goalId] ?? 0;
  }

  const start = userData({ pay: deposit("2026-01-05", 300) });
  const there = moveAgain(start, 1, "from", "to");
  const back = moveAgain(there, 2, "to", "from");
  const thereAgain = moveAgain(back, 3, "from", "to");

  it("keeps the goal's funding when it comes back the same day", () => {
    expect(funding(back, "from")).toBe(300);
  });

  it("keeps the goal's funding when it moves away again the same day", () => {
    expect(funding(thereAgain, "to")).toBe(300);
  });

  describe("with a goal left behind that the transfer could overfill", () => {
    // The bike takes 400 of its 500 target, and the car the other 200.
    const crowded: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: {
          bike: { name: "Bike", targetAmount: 500, priority: 1 },
          car: { name: "Car", targetAmount: 100_000, priority: 2 },
        },
        to: {},
      },
      budgetLedgerTransactions: { from: { pay: deposit("2026-01-05", 600) } },
    };
    const twice = moveAgain(
      moveAgain(moveAgain(crowded, 1, "from", "to"), 2, "to", "from"),
      3,
      "from",
      "to",
    );

    it("leaves the other goal's funding in the old ledger", () => {
      expect(funding(twice, "from", "car")).toBe(200);
    });

    it("brings the goal back with its funding once more", () => {
      expect(funding(moveAgain(twice, 4, "to", "from"), "from")).toBe(400);
    });
  });
  describe("with a deposit on the day of the moves", () => {
    // The bike takes 400 of its 500 target, and the car the other 200.
    const paidThatDay: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: {
          bike: { name: "Bike", targetAmount: 500, priority: 1 },
          car: { name: "Car", targetAmount: 100_000, priority: 2 },
        },
        to: {},
      },
      budgetLedgerTransactions: {
        from: {
          pay: deposit("2026-01-05", 300),
          payday: deposit("2026-05-04", 300),
        },
      },
    };
    const roundTrip = moveAgain(
      moveAgain(paidThatDay, 1, "from", "to"),
      2,
      "to",
      "from",
    );

    it("brings the goal back with its funding", () => {
      expect(funding(roundTrip, "from")).toBe(400);
    });

    it("leaves the other goal's funding", () => {
      expect(funding(roundTrip, "from", "car")).toBe(200);
    });

    it("brings the goal back with its funding after two round trips", () => {
      const twice = moveAgain(
        moveAgain(roundTrip, 3, "from", "to"),
        4,
        "to",
        "from",
      );
      expect(funding(twice, "from")).toBe(400);
    });
  });
  describe("moved once onto a ledger with a deposit that day", () => {
    const paidOnArrival: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: { bike: { name: "Bike", targetAmount: 500, priority: 1 } },
        to: { shed: { name: "Shed", targetAmount: 100, priority: 1 } },
      },
      budgetLedgerTransactions: {
        from: { pay: deposit("2026-01-05", 300) },
        to: { payday: deposit("2026-05-04", 300) },
      },
    };

    it("shares the new ledger's deposit with the goal", () => {
      expect(funding(moveAgain(paidOnArrival, 1, "from", "to"), "to")).toBe(
        500,
      );
    });
  });
  describe("with deposits in both ledgers on the day of the moves", () => {
    const paidInBoth: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: {
          bike: { name: "Bike", targetAmount: 100_000, priority: 1 },
          car: { name: "Car", targetAmount: 100_000, priority: 2 },
        },
        to: { shed: { name: "Shed", targetAmount: 100_000, priority: 1 } },
      },
      budgetLedgerTransactions: {
        from: {
          pay: deposit("2026-01-05", 300),
          payday: deposit("2026-05-04", 300),
        },
        to: { payday: deposit("2026-05-04", 300) },
      },
    };
    const once = moveAgain(paidInBoth, 1, "from", "to");
    const backAndThereAgain = moveAgain(
      moveAgain(once, 2, "to", "from"),
      3,
      "from",
      "to",
    );

    it("leaves the new ledger's goal as one move did", () => {
      expect(funding(backAndThereAgain, "to", "shed")).toBe(
        funding(once, "to", "shed"),
      );
    });

    it("leaves nothing below zero in the new ledger", () => {
      expect(replay(backAndThereAgain, "to").unassigned).toBe(0);
    });
  });

  describe("created on the day it moves away and back", () => {
    const newThatDay: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: {
          car: { name: "Car", targetAmount: 100_000, priority: 1 },
          bike: {
            name: "Bike",
            targetAmount: 100_000,
            priority: 2,
            createdAt: "2026-05-04",
          },
        },
        to: {},
      },
      budgetLedgerTransactions: {
        from: { payday: deposit("2026-05-04", 300) },
      },
    };
    const roundTrip = moveAgain(
      moveAgain(newThatDay, 1, "from", "to"),
      2,
      "to",
      "from",
    );

    it("leaves the other goal's funding", () => {
      expect(funding(roundTrip, "from", "car")).toBe(
        funding(newThatDay, "from", "car"),
      );
    });

    it("leaves nothing below zero", () => {
      expect(replay(roundTrip, "from").unassigned).toBe(0);
    });
  });
  describe("closed, moved away and back, and reopened that day", () => {
    const closedEarlier: StoredUserData = {
      budgetLedgerSavingsGoals: {
        from: {
          car: { name: "Car", targetAmount: 100_000, priority: 1 },
          bike: {
            name: "Bike",
            targetAmount: 100_000,
            priority: 2,
            closedAt: "2026-02-01",
          },
        },
        to: {},
      },
      budgetLedgerTransactions: {
        from: { payday: deposit("2026-05-04", 300) },
      },
    };
    const back = moveAgain(
      moveAgain(closedEarlier, 1, "from", "to"),
      2,
      "to",
      "from",
    );
    const bike = back.budgetLedgerSavingsGoals?.["from"]?.["bike"];
    if (bike === undefined) throw new Error("No bike stored");
    const reopened: StoredUserData = {
      ...back,
      budgetLedgerSavingsGoals: {
        ...back.budgetLedgerSavingsGoals,
        from: {
          ...back.budgetLedgerSavingsGoals?.["from"],
          bike: { ...bike, closedAt: undefined, priority: 2 },
        },
      },
    };

    it("shares that day's deposit with the reopened goal", () => {
      expect(funding(reopened, "from")).toBe(100);
    });
  });
});
