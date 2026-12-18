import { describe, expect, it } from "vitest";

import { makeGoal } from "@/lib/goal-ledger-funding-tests/fixtures";
import { ledgerReflowRecipients } from "@/lib/goal-ledger-recipients";
import { at, order } from "@/lib/goal-ledger-recipients-tests/order";

describe("ledgerReflowRecipients — closings among later changes", () => {
  it("keeps a closed goal behind a goal above it that closed later", () => {
    // A=1, X=2, B=3. X closes Feb 1 (B to 2). B moves to the top Mar 1
    // (B=1, A=2). A closes Apr 1 from 2.
    const goals = [
      makeGoal({
        id: "a",
        priority: 2,
        closedAt: "2026-04-01",
        priorSettings: { "2026-03-01": at(1) },
      }),
      makeGoal({ id: "x", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-02-01": at(3), "2026-03-01": at(2) },
      }),
    ];
    expect(order(goals, "2026-05-01")).toEqual(["b", "a", "x"]);
  });

  it("keeps a closed goal behind a goal above it that moved back and closed", () => {
    // A=1, X=2. X closes Feb 1. A moves away Mar 1 and back Mar 5, then
    // closes Apr 1.
    const goals = [
      makeGoal({
        id: "a-old",
        movedGoalId: "a",
        priority: 1,
        closedAt: "2026-03-01",
        deletedAt: "2026-03-01",
      }),
      makeGoal({
        id: "a",
        priority: 1,
        createdAt: "2026-03-05",
        closedAt: "2026-04-01",
        arrivalTransferId: "t1",
      }),
      makeGoal({ id: "x", priority: 2, closedAt: "2026-02-01" }),
    ];
    expect(order(goals, "2026-05-01")).toEqual(["a", "x"]);
  });

  it("keeps two goals closing the same day in their order, the higher first", () => {
    // A=1, B=2, C=3. A closes, then B, on Apr 1 (B to 1, then C to 1).
    const goals = [
      makeGoal({ id: "a", priority: 1, closedAt: "2026-04-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        closedAt: "2026-04-01",
        priorSettings: { "2026-04-01": at(2) },
      }),
      makeGoal({
        id: "c",
        priority: 1,
        priorSettings: { "2026-04-01": at(3) },
      }),
    ];
    expect(order(goals, "2026-05-01")).toEqual(["a", "b", "c"]);
  });

  it("keeps two goals closing the same day in their order, the lower first", () => {
    // A=1, X=2, B=3. X closes, then A, on Apr 1 (B to 2, then to 1).
    const goals = [
      makeGoal({ id: "a", priority: 1, closedAt: "2026-04-01" }),
      makeGoal({ id: "x", priority: 2, closedAt: "2026-04-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-04-01": at(3) },
      }),
    ];
    expect(order(goals, "2026-04-01", ["a", "x"])).toEqual(["a", "x", "b"]);
  });

  it("reads who was above from before a reorder made on the closing day", () => {
    // A=1, X=2, B=3. X closes Apr 1 (B to 2), then B moves to the top (B=1,
    // A=2) the same day.
    const goals = [
      makeGoal({
        id: "a",
        priority: 2,
        priorSettings: { "2026-04-01": at(1) },
      }),
      makeGoal({ id: "x", priority: 2, closedAt: "2026-04-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-04-01": at(3) },
      }),
    ];
    expect(order(goals, "2026-05-01")).toEqual(["b", "a", "x"]);
  });

  it("gives three closed goals distinct ranks after a reorder between closings", () => {
    // A=1, Z=2, X=3, Y=4. X closes Feb 1 (Y to 3). Y moves above Z Mar 1
    // (Y=2, Z=3). Y closes Mar 5 (Z to 2). Z closes Apr 1.
    const goals = [
      makeGoal({ id: "a", priority: 1 }),
      makeGoal({ id: "x", priority: 3, closedAt: "2026-02-01" }),
      makeGoal({
        id: "y",
        priority: 2,
        closedAt: "2026-03-05",
        priorSettings: { "2026-02-01": at(4), "2026-03-01": at(3) },
      }),
      makeGoal({
        id: "z",
        priority: 2,
        closedAt: "2026-04-01",
        priorSettings: { "2026-03-01": at(2), "2026-03-05": at(3) },
      }),
    ];
    expect(order(goals, "2026-05-01")).toEqual(["a", "y", "z", "x"]);
  });

  it("gives a goal deleted that day while it owes no room", () => {
    // $400 funded, $600 spent, $1,000 target: unassigned money settles the
    // $200 it owes, so it takes none of the day's deposits.
    const goal = makeGoal({
      id: "trip",
      priority: 1,
      targetAmount: 1000,
      closedAt: "2026-04-01",
      deletedAt: "2026-04-01",
    });
    expect(
      ledgerReflowRecipients([goal], "2026-04-01", ["trip"], {
        funded: new Map([["trip", 40_000]]),
        spent: new Map([["trip", 60_000]]),
      })[0]?.roomCents,
    ).toBe(0);
  });

  it("gives a goal deleted that day with nothing owed room up to its target", () => {
    // $400 funded, $300 spent, $1,000 target: like any goal closing that day,
    // it takes deposits up to its target and gives back what it didn't spend.
    const goal = makeGoal({
      id: "trip",
      priority: 1,
      targetAmount: 1000,
      closedAt: "2026-04-01",
      deletedAt: "2026-04-01",
    });
    expect(
      ledgerReflowRecipients([goal], "2026-04-01", ["trip"], {
        funded: new Map([["trip", 40_000]]),
        spent: new Map([["trip", 30_000]]),
      })[0]?.roomCents,
    ).toBe(60_000);
  });
});
