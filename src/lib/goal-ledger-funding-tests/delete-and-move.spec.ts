import { describe, expect, it } from "vitest";

import { withGoalFunding } from "@/lib/funded-savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  makeDeposit,
  makeGoal,
  makeGoalPurchase,
} from "@/lib/goal-ledger-funding-tests/fixtures";

// Deleted on 02-01, after spending 100 of the 200 it held.
const deletedTrip = makeGoal({
  id: "trip",
  priority: 1,
  closedAt: "2026-02-01",
  deletedAt: "2026-02-01",
});
const buffer = makeGoal({ id: "buffer", priority: 2 });

describe("computeLedgerGoalFunding — deleted goals", () => {
  it("gives a deleted goal's unspent funding to the open goals on the day it was deleted", () => {
    const { funded } = computeLedgerGoalFunding(
      [deletedTrip, buffer],
      [
        makeDeposit("2026-01-05", 300),
        makeGoalPurchase("trip", "2026-01-10", 100),
      ],
    );
    expect(funded["buffer"]).toBe(200);
  });

  it("leaves a deleted goal out of the goals it funds", () => {
    const funded = withGoalFunding([deletedTrip, buffer], []);
    expect(funded.map((goal) => goal.id)).toEqual(["buffer"]);
  });
});

describe("computeLedgerGoalFunding — moved goals", () => {
  const roof = makeGoal({ id: "roof", priority: 1 });

  it("funds a moved goal alone with the funding it brought", () => {
    const { funded } = computeLedgerGoalFunding(
      [roof, makeGoal({ id: "bike", priority: 2, createdAt: "2026-05-04" })],
      [makeDeposit("2026-05-04", 300, { goalId: "bike" })],
    );
    expect(funded).toEqual({ roof: 0, bike: 300 });
  });

  it("shares what a moved goal brought beyond its target as a deposit", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        roof,
        makeGoal({
          id: "bike",
          priority: 2,
          targetAmount: 200,
          createdAt: "2026-05-04",
        }),
      ],
      [makeDeposit("2026-05-04", 300, { goalId: "bike" })],
    );
    expect(funded).toEqual({ roof: 100, bike: 200 });
  });

  it("treats funding brought for a goal not in the ledger as a plain deposit", () => {
    const { funded } = computeLedgerGoalFunding(
      [roof],
      [makeDeposit("2026-05-04", 300, { goalId: "gone" })],
    );
    expect(funded["roof"]).toBe(300);
  });

  it("leaves the old ledger's goals as they were when a goal moves out with its funding", () => {
    // The goal's old-ledger record, deleted on the move, and the transfer out.
    const movedOut = makeGoal({
      id: "bike-old",
      priority: 1,
      closedAt: "2026-05-04",
      deletedAt: "2026-05-04",
    });
    const { funded } = computeLedgerGoalFunding(
      [movedOut, makeGoal({ id: "tent", priority: 2 })],
      [
        makeDeposit("2026-01-05", 300),
        makeGoalPurchase("bike-old", "2026-05-04", 200),
      ],
    );
    expect(funded["tent"]).toBe(100);
  });
});

describe("computeLedgerGoalFunding — a goal that moved through the ledger", () => {
  // The bike arrived on 05-01 with 300 and moved on to a third ledger on 06-01.
  const passedThrough = makeGoal({
    id: "bike-here",
    movedGoalId: "bike",
    priority: 2,
    createdAt: "2026-05-01",
    closedAt: "2026-06-01",
    deletedAt: "2026-06-01",
  });
  const roof = makeGoal({ id: "roof", priority: 1 });
  const transfers = [
    makeDeposit("2026-05-01", 300, {
      goalId: "bike",
      transferId: "bike-there",
    }),
    {
      ...makeGoalPurchase("bike-here", "2026-06-01", 300),
      transferId: "bike-here",
    },
  ];

  it("keeps what it brought with it after it moves on", () => {
    const { funded } = computeLedgerGoalFunding(
      [roof, passedThrough],
      transfers,
    );
    expect(funded).toEqual({ roof: 0, "bike-here": 300 });
  });

  it("funds it only with what it brings when it moves back", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        roof,
        passedThrough,
        makeGoal({ id: "bike", priority: 2, createdAt: "2026-07-01" }),
      ],
      [
        ...transfers,
        makeDeposit("2026-07-01", 300, {
          goalId: "bike",
          transferId: "bike-last",
        }),
      ],
    );
    expect(funded).toEqual({ roof: 0, "bike-here": 300, bike: 300 });
  });
});

describe("computeLedgerGoalFunding — the day a goal leaves", () => {
  it("splits that day's deposits as they were split before it left", () => {
    // Bike moved out on 05-04 with the 300 it held, and Tent's priority closed
    // up to Bike's that day: Bike, closing, ranks ahead of it.
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({ id: "car", priority: 1, targetAmount: 5000 }),
        makeGoal({
          id: "bike-old",
          priority: 2,
          targetAmount: 5000,
          closedAt: "2026-05-04",
          deletedAt: "2026-05-04",
        }),
        makeGoal({
          id: "tent",
          priority: 2,
          targetAmount: 5000,
          priorSettings: { "2026-05-04": { priority: 3, targetAmount: 5000 } },
        }),
      ],
      [
        makeDeposit("2026-05-04", 1100),
        {
          ...makeGoalPurchase("bike-old", "2026-05-04", 300),
          transferId: "bike-old",
        },
      ],
    );
    expect(funded).toEqual({ car: 600, "bike-old": 300, tent: 200 });
  });
});

describe("computeLedgerGoalFunding — a goal changed again the day another closes", () => {
  it("leaves earlier days' funding as it was", () => {
    // Trip closed on 02-01, Buffer closed up to its priority that day, and
    // then Car and Buffer swapped places the same day.
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "car",
          priority: 3,
          targetAmount: 5000,
          priorSettings: { "2026-02-01": { priority: 1, targetAmount: 5000 } },
        }),
        makeGoal({
          id: "trip",
          priority: 2,
          targetAmount: 5000,
          closedAt: "2026-02-01",
        }),
        makeGoal({
          id: "buffer",
          priority: 1,
          targetAmount: 5000,
          priorSettings: { "2026-02-01": { priority: 3, targetAmount: 5000 } },
        }),
      ],
      [makeDeposit("2026-01-05", 1100)],
    );
    // January splits 600/300/200 by the old order; Trip's 300 comes back on
    // 02-01 by the new one, Buffer first: 200 to Buffer, 100 to Car.
    expect(funded).toEqual({ car: 700, trip: 0, buffer: 400 });
  });
});
