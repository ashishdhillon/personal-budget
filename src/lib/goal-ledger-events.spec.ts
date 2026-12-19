import { describe, expect, it } from "vitest";

import { ledgerEventDays } from "@/lib/goal-ledger-events";
import {
  makeDeposit,
  makeExpense,
  makeGoal,
  makeGoalPurchase,
} from "@/lib/goal-ledger-funding-tests/fixtures";

const trip = makeGoal({ id: "trip" });

describe("ledgerEventDays", () => {
  it("leaves a goal's purchases out of the day's net", () => {
    const [day] = ledgerEventDays(
      [trip],
      [
        makeDeposit("2026-01-05", 300),
        makeGoalPurchase("trip", "2026-01-05", 100),
      ],
    );
    expect(day?.netCents).toBe(30_000);
  });

  it("keeps a purchase for a goal not in the ledger in the day's net", () => {
    const [day] = ledgerEventDays(
      [trip],
      [
        makeDeposit("2026-01-05", 300),
        makeGoalPurchase("gone", "2026-01-05", 100),
      ],
    );
    expect(day?.netCents).toBe(20_000);
  });

  it("records a goal's transfer in apart from the day's net", () => {
    const [day] = ledgerEventDays(
      [trip],
      [makeDeposit("2026-01-05", 300, { goalId: "trip" })],
    );
    expect(day?.transfersIn).toEqual([{ goalId: "trip", cents: 30_000 }]);
  });

  it("keeps a transfer in for a goal not in the ledger in the day's net", () => {
    const [day] = ledgerEventDays(
      [trip],
      [makeDeposit("2026-01-05", 300, { goalId: "gone" })],
    );
    expect(day?.netCents).toBe(30_000);
  });

  it("adds a day for a closing with no transactions", () => {
    const days = ledgerEventDays([{ ...trip, closedAt: "2026-02-01" }], []);
    expect(days).toEqual([
      expect.objectContaining({ date: "2026-02-01", closingGoalIds: ["trip"] }),
    ]);
  });

  it("skips a closing reopened on the same day", () => {
    const days = ledgerEventDays(
      [
        {
          ...trip,
          closedPeriods: [{ closedAt: "2026-02-01", reopenedAt: "2026-02-01" }],
        },
      ],
      [],
    );
    expect(days).toEqual([]);
  });

  it("adds a day for a settings change", () => {
    const days = ledgerEventDays(
      [
        {
          ...trip,
          priorSettings: { "2026-03-01": { priority: 2, targetAmount: 500 } },
        },
      ],
      [],
    );
    expect(days.map((day) => day.date)).toEqual(["2026-03-01"]);
  });

  it("orders the days by date", () => {
    const days = ledgerEventDays(
      [{ ...trip, closedAt: "2026-02-01" }],
      [makeExpense("2026-03-01", 10), makeDeposit("2026-01-05", 300)],
    );
    expect(days.map((day) => day.date)).toEqual([
      "2026-01-05",
      "2026-02-01",
      "2026-03-01",
    ]);
  });
});

describe("ledgerEventDays — a moved goal's transfers in", () => {
  const day = "2026-05-04";
  // The record left by a first move claims no transfer; a later one does.
  const firstStay = makeGoal({
    id: "bike-old-1",
    movedGoalId: "bike",
    deletedAt: day,
  });
  const laterStay = makeGoal({
    id: "bike-old-3",
    movedGoalId: "bike",
    createdAt: day,
    deletedAt: day,
    arrivalTransferId: "t2",
  });

  function holderOf(
    goals: Parameters<typeof ledgerEventDays>[0],
    transferId: string | undefined,
  ) {
    const [event] = ledgerEventDays(goals, [
      makeDeposit(day, 300, { goalId: "bike", transferId }),
    ]);
    return event?.transfersIn[0]?.goalId;
  }

  it("goes to the record that claims it, before one that claims none", () => {
    expect(holderOf([firstStay, laterStay], "t2")).toBe("bike-old-3");
  });

  it("skips a goal that arrived with another transfer", () => {
    const bike = makeGoal({
      id: "bike",
      createdAt: day,
      arrivalTransferId: "t3",
    });
    expect(holderOf([bike], "t1")).toBeUndefined();
  });

  it("goes to a goal that claims none when no record claims it", () => {
    const bike = makeGoal({ id: "bike", createdAt: day });
    expect(holderOf([bike, laterStay], "t1")).toBe("bike");
  });

  it("goes to a goal that claims none when it has no transfer id", () => {
    const bike = makeGoal({ id: "bike", createdAt: day });
    expect(holderOf([bike], undefined)).toBe("bike");
  });

  it("lists a goal on the day it was deleted", () => {
    const days = ledgerEventDays(
      [{ ...trip, closedAt: "2026-02-01", deletedAt: "2026-03-01" }],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(
      days.find((day) => day.date === "2026-03-01")?.deletedGoalIds,
    ).toEqual(["trip"]);
  });
});
