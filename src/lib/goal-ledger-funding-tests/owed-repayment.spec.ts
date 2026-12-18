import { describe, expect, it } from "vitest";

import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  makeDeposit,
  makeGoal,
  makeGoalPurchase,
} from "@/lib/goal-ledger-funding-tests/fixtures";

const trip = makeGoal({ id: "trip", priority: 1, targetAmount: 1000 });
const buffer = makeGoal({ id: "buffer", priority: 2 });

describe("computeLedgerGoalFunding — a purchase beyond the goal's funding", () => {
  it("covers it from unassigned money above zero", () => {
    // The goal takes $100 of $500; its $400 purchase takes $300 more from
    // the $400 no goal holds.
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, targetAmount: 100 }],
      [
        makeDeposit("2026-01-02", 500),
        makeGoalPurchase("trip", "2026-01-03", 400),
      ],
    );
    expect(funded["trip"]).toBe(400);
  });

  it("leaves owed only what unassigned money can't cover", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, targetAmount: 100 }],
      [
        makeDeposit("2026-01-02", 150),
        makeGoalPurchase("trip", "2026-01-03", 400),
      ],
    );
    expect(funded["trip"]).toBe(150);
  });

  it("never takes unassigned money below zero", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [trip],
      [
        makeDeposit("2026-01-02", 100),
        makeGoalPurchase("trip", "2026-01-03", 400),
      ],
    );
    expect(unassigned).toBe(0);
  });

  it("keeps the ledger balanced: unassigned plus every goal's unspent funding", () => {
    const { funded, unassigned } = computeLedgerGoalFunding(
      [
        { ...trip, priority: 2 },
        { ...buffer, priority: 1 },
      ],
      [
        makeGoalPurchase("trip", "2026-01-03", 600),
        makeDeposit("2026-01-05", 300),
      ],
    );
    // The ledger holds $300 − $600 = −$300.
    expect(
      unassigned + (funded["trip"] ?? 0) - 600 + (funded["buffer"] ?? 0),
    ).toBe(-300);
  });
});

describe("computeLedgerGoalFunding — repaying an owed goal", () => {
  it("repays it at its own priority, not ahead of the goals above it", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        { ...trip, priority: 2 },
        { ...buffer, priority: 1 },
      ],
      [
        makeGoalPurchase("trip", "2026-01-03", 600),
        makeDeposit("2026-01-05", 300),
      ],
    );
    expect(funded).toEqual({ buffer: 200, trip: 100 });
  });

  it("funds it up to what it spent, past its target", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, targetAmount: 100 }],
      [
        makeGoalPurchase("trip", "2026-01-03", 400),
        makeDeposit("2026-01-05", 1000),
      ],
    );
    expect(funded["trip"]).toBe(400);
  });

  it("funds it only to its target once the purchase is deleted", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, targetAmount: 100 }],
      [makeDeposit("2026-01-05", 1000)],
    );
    expect(funded["trip"]).toBe(100);
  });
});

describe("computeLedgerGoalFunding — a closed goal still owed", () => {
  // Trip closed with its purchase on Feb 1; buffer moved up to priority 1.
  const closedTrip = { ...trip, closedAt: "2026-02-01" };
  const movedUp = {
    ...buffer,
    priority: 1,
    priorSettings: { "2026-02-01": { priority: 2, targetAmount: 10_000 } },
  };
  const purchase = makeGoalPurchase("trip", "2026-02-01", 500);

  it("keeps being repaid, at the priority it closed with", () => {
    const { funded } = computeLedgerGoalFunding(
      [closedTrip, movedUp],
      [purchase, makeDeposit("2026-03-01", 300)],
    );
    expect(funded).toEqual({ buffer: 100, trip: 200 });
  });

  it("is repaid only what it owes", () => {
    const { funded } = computeLedgerGoalFunding(
      [closedTrip, movedUp],
      [purchase, makeDeposit("2026-03-01", 9000)],
    );
    expect(funded["trip"]).toBe(500);
  });

  it("settles its debt from unassigned money once deleted", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...closedTrip, deletedAt: "2026-02-15" }, movedUp],
      [purchase, makeDeposit("2026-03-01", 300)],
    );
    // The $300 refills the $500 the deleted goal owed; buffer gets nothing.
    expect(funded).toEqual({ buffer: 0, trip: 500 });
  });
});

describe("computeLedgerGoalFunding — owed goals' edge cases", () => {
  it("settles at once a purchase dated after its goal was deleted", () => {
    const deleted = {
      ...trip,
      closedAt: "2026-02-01",
      deletedAt: "2026-02-01",
    };
    const { funded } = computeLedgerGoalFunding(
      [deleted, buffer],
      [
        makeGoalPurchase("trip", "2026-02-10", 500),
        makeDeposit("2026-03-01", 300),
      ],
    );
    // The $300 refills unassigned money; the hidden goal takes none of it.
    expect(funded).toEqual({ buffer: 0, trip: 500 });
  });

  it("repays a goal during a closed period it later reopened from", () => {
    const reopened = {
      ...trip,
      closedPeriods: [{ closedAt: "2026-02-01", reopenedAt: "2026-04-01" }],
    };
    const { funded } = computeLedgerGoalFunding(
      [reopened],
      [
        makeGoalPurchase("trip", "2026-02-01", 500),
        makeDeposit("2026-03-01", 200),
      ],
    );
    expect(funded["trip"]).toBe(200);
  });
});

describe("computeLedgerGoalFunding — what each goal owes", () => {
  it("reports what an owed goal still owes", () => {
    const { owed } = computeLedgerGoalFunding(
      [
        { ...trip, priority: 2 },
        { ...buffer, priority: 1 },
      ],
      [
        makeGoalPurchase("trip", "2026-01-03", 600),
        makeDeposit("2026-01-05", 300),
      ],
    );
    expect(owed).toEqual({ trip: 500 });
  });

  it("settles an open goal deleted while owed from unassigned money, taking none of that day's deposit", () => {
    // Deleting an open goal closes it the same day. While it owes, it takes
    // no share of the day's deposit; unassigned money settles what it owes.
    const { funded, owed, unassigned } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-01-05", deletedAt: "2026-01-05" }, buffer],
      [
        makeGoalPurchase("trip", "2026-01-03", 600),
        makeDeposit("2026-01-05", 300),
      ],
    );
    // Buffer takes the whole $300; trip's $600 owed comes out of unassigned
    // money.
    expect({ funded, owed, unassigned }).toEqual({
      funded: { buffer: 300, trip: 600 },
      owed: {},
      unassigned: -600,
    });
  });

  it("repays a goal closing owed from another goal closing the same day", () => {
    const { funded, owed } = computeLedgerGoalFunding(
      [
        { ...trip, closedAt: "2026-01-05" },
        { ...buffer, closedAt: "2026-01-05", targetAmount: 300 },
      ],
      [
        makeDeposit("2026-01-02", 300),
        makeGoalPurchase("trip", "2026-01-05", 1000),
      ],
    );
    // Trip spends its $200 and owes $800; buffer's $100 release repays it.
    expect({ funded, owed }).toEqual({
      funded: { buffer: 0, trip: 300 },
      owed: { trip: 700 },
    });
  });
});
