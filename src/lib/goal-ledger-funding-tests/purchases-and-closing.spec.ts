import { describe, expect, it } from "vitest";

import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  makeDeposit,
  makeExpense,
  makeGoal,
  makeGoalPurchase,
} from "@/lib/goal-ledger-funding-tests/fixtures";

const trip = makeGoal({ id: "trip", priority: 1 });
const buffer = makeGoal({ id: "buffer", priority: 2 });

describe("computeLedgerGoalFunding — goal purchases", () => {
  it("spends a goal's funding without changing it", () => {
    const { funded } = computeLedgerGoalFunding(
      [trip],
      [
        makeDeposit("2026-01-02", 500),
        makeGoalPurchase("trip", "2026-01-03", 200),
      ],
    );
    expect(funded["trip"]).toBe(500);
  });

  it("raises a goal's funding to cover a purchase beyond it", () => {
    const { funded } = computeLedgerGoalFunding(
      [trip],
      [
        makeDeposit("2026-01-02", 100),
        makeGoalPurchase("trip", "2026-01-03", 400),
      ],
    );
    expect(funded["trip"]).toBe(400);
  });

  it("pays a purchase beyond the goal's funding from unassigned money", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [{ ...trip, targetAmount: 100 }],
      [
        makeDeposit("2026-01-02", 500),
        makeGoalPurchase("trip", "2026-01-03", 400),
      ],
    );
    expect(unassigned).toBe(100);
  });

  it("repays an overspending purchase once, through unassigned money", () => {
    // $400 bought with nothing funded: the next $400 refills the ledger, and
    // only what comes after funds the goal again.
    const { funded } = computeLedgerGoalFunding(
      [trip],
      [
        makeGoalPurchase("trip", "2026-01-03", 400),
        makeDeposit("2026-01-05", 400),
        makeDeposit("2026-01-06", 100),
      ],
    );
    expect(funded["trip"]).toBe(500);
  });

  it("lets a same-day deposit fund a same-day purchase", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [trip],
      [
        makeGoalPurchase("trip", "2026-01-03", 300),
        makeDeposit("2026-01-03", 300),
      ],
    );
    expect(unassigned).toBe(0);
  });

  it("lets a goal that closes on its purchase day take that day's deposits", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-02-01" }, buffer],
      [
        makeDeposit("2026-01-01", 300),
        makeDeposit("2026-02-01", 200),
        makeGoalPurchase("trip", "2026-02-01", 500),
      ],
    );
    expect(unassigned).toBe(-166.67);
  });

  it("treats a purchase for a goal not in the ledger as a plain expense", () => {
    const { funded } = computeLedgerGoalFunding(
      [trip],
      [
        makeGoalPurchase("gone", "2026-01-03", 100),
        makeDeposit("2026-01-05", 300),
      ],
    );
    expect(funded["trip"]).toBe(200);
  });

  it("nets a purchase for a goal not in the ledger against the same day's deposit", () => {
    const { funded } = computeLedgerGoalFunding(
      [trip],
      [
        makeDeposit("2026-01-03", 300),
        makeGoalPurchase("gone", "2026-01-03", 100),
      ],
    );
    expect(funded["trip"]).toBe(200);
  });
});

describe("computeLedgerGoalFunding — closing", () => {
  const deposit = makeDeposit("2026-01-02", 900);

  it("keeps a closed goal funded only for what it spent", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-03-01" }],
      [deposit, makeGoalPurchase("trip", "2026-02-01", 400)],
    );
    expect(funded["trip"]).toBe(400);
  });

  it("gives a closed goal's unspent funding to the open goals", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        { ...trip, closedAt: "2026-03-01" },
        { ...buffer, createdAt: "2026-02-15" },
      ],
      [deposit, makeGoalPurchase("trip", "2026-02-01", 400)],
    );
    expect(funded["buffer"]).toBe(500);
  });

  it("keeps what the open goals can't take as unassigned money", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-03-01" }],
      [deposit, makeGoalPurchase("trip", "2026-02-01", 400)],
    );
    expect(unassigned).toBe(500);
  });

  it("refills unassigned money below zero before the open goals take a release", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-01-10" }, buffer],
      [makeDeposit("2026-01-02", 300), makeExpense("2026-01-05", 200)],
    );
    expect(funded["buffer"]).toBe(100);
  });

  it("re-flows the difference when a closed goal's purchase shrinks", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        { ...trip, closedAt: "2026-03-01" },
        { ...buffer, createdAt: "2026-02-15" },
      ],
      [deposit, makeGoalPurchase("trip", "2026-02-01", 150)],
    );
    expect(funded).toEqual({ trip: 150, buffer: 750 });
  });

  it("re-flows everything when a closed goal's purchase is deleted", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        { ...trip, closedAt: "2026-03-01" },
        { ...buffer, createdAt: "2026-02-15" },
      ],
      [deposit],
    );
    expect(funded).toEqual({ trip: 0, buffer: 900 });
  });

  it("gives a closed goal nothing from later deposits", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...trip, closedAt: "2026-03-01" }, buffer],
      [makeDeposit("2026-03-05", 300)],
    );
    expect(funded["trip"]).toBe(0);
  });

  it("gives a reopened goal nothing for the days it was closed", () => {
    const reopened = {
      ...trip,
      closedPeriods: [{ closedAt: "2026-03-01", reopenedAt: "2026-04-01" }],
    };
    const { funded } = computeLedgerGoalFunding(
      [reopened, buffer],
      [makeDeposit("2026-03-05", 300)],
    );
    expect(funded["trip"]).toBe(0);
  });

  it("funds a reopened goal again from the day it reopened", () => {
    const reopened = {
      ...trip,
      closedPeriods: [{ closedAt: "2026-03-01", reopenedAt: "2026-04-01" }],
    };
    const { funded } = computeLedgerGoalFunding(
      [reopened],
      [makeDeposit("2026-04-05", 300)],
    );
    expect(funded["trip"]).toBe(300);
  });

  it("keeps a goal's funding when it closed and reopened on the same day", () => {
    const reopened = {
      ...trip,
      closedPeriods: [{ closedAt: "2026-03-01", reopenedAt: "2026-03-01" }],
    };
    const { funded } = computeLedgerGoalFunding(
      [reopened, buffer],
      [makeDeposit("2026-01-02", 300)],
    );
    expect(funded["trip"]).toBe(200);
  });

  it("releases funding on the closing day even with no transactions that day", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        { ...trip, closedAt: "2026-03-01" },
        { ...buffer, createdAt: "2026-02-15" },
      ],
      [deposit, makeExpense("2026-03-10", 1)],
    );
    expect(funded["buffer"]).toBe(900);
  });
});
