import { describe, expect, it } from "vitest";

import { makeGoal } from "@/lib/goal-ledger-funding-tests/fixtures";
import { ledgerReflowRecipients } from "@/lib/goal-ledger-recipients";
import { at, order } from "@/lib/goal-ledger-recipients-tests/order";

describe("ledgerReflowRecipients — ranking closed goals", () => {
  it("ranks a goal closing that day ahead of the goal that took its number", () => {
    // A=1, X=2, N=3. X closes Apr 1 and N moves up to 2 that day.
    const goals = [
      makeGoal({ id: "a", priority: 1 }),
      makeGoal({ id: "x", priority: 2, closedAt: "2026-04-01" }),
      makeGoal({
        id: "n",
        priority: 2,
        priorSettings: { "2026-04-01": at(3) },
      }),
    ];
    expect(order(goals, "2026-04-01", ["x"])).toEqual(["a", "x", "n"]);
  });

  it("keeps a closed goal ahead of the goals it outranked as goals above it close", () => {
    // A=1, B=2, C=3, D=4. B closes Feb 1, then A closes Mar 1.
    const goals = [
      makeGoal({ id: "a", priority: 1, closedAt: "2026-03-01" }),
      makeGoal({ id: "b", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "c",
        priority: 1,
        priorSettings: { "2026-02-01": at(3), "2026-03-01": at(2) },
      }),
      makeGoal({
        id: "d",
        priority: 2,
        priorSettings: { "2026-02-01": at(4), "2026-03-01": at(3) },
      }),
    ];
    expect(order(goals)).toEqual(["a", "b", "c", "d"]);
  });

  it("ranks a closed goal after the goals that were above it, once reordered", () => {
    // A=1, G=2, B=3. G closes Feb 1 (B to 2), then B moves above A on Mar 1.
    const goals = [
      makeGoal({
        id: "a",
        priority: 2,
        priorSettings: { "2026-03-01": at(1) },
      }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-02-01": at(3), "2026-03-01": at(2) },
      }),
    ];
    expect(order(goals)).toEqual(["b", "a", "g"]);
  });

  it("ranks a closed goal ahead of a goal created later below it", () => {
    // A=1, G=2. G closes Feb 1; N is created at 2 on Mar 1.
    const goals = [
      makeGoal({ id: "a", priority: 1 }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({ id: "n", priority: 2, createdAt: "2026-03-01" }),
    ];
    expect(order(goals)).toEqual(["a", "g", "n"]);
  });

  it("ranks a closed goal behind a goal created later above it", () => {
    // A=1, G=2. G closes Feb 1; N is created at 1 on Mar 1, A moving to 2.
    const goals = [
      makeGoal({
        id: "a",
        priority: 2,
        priorSettings: { "2026-03-01": at(1) },
      }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({ id: "n", priority: 1, createdAt: "2026-03-01" }),
    ];
    expect(order(goals)).toEqual(["n", "a", "g"]);
  });

  it("keeps a closed goal behind a goal above it that moved away and back", () => {
    // A=1, G=2, B=3. G closes Feb 1 (B to 2). A moves away Mar 1 (B to 1)
    // and back Mar 5 at 1 (B to 2), as a new record.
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
        arrivalTransferId: "t1",
      }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "b",
        priority: 2,
        priorSettings: {
          "2026-02-01": at(3),
          "2026-03-01": at(2),
          "2026-03-05": at(1),
        },
      }),
    ];
    expect(order(goals)).toEqual(["a", "g", "b"]);
  });

  it("keeps two closed goals in order when the higher one closed first", () => {
    // G=1, A=2, B=3. G closes Feb 1 (A to 1, B to 2); A closes Mar 1 (B to 1).
    const goals = [
      makeGoal({ id: "g", priority: 1, closedAt: "2026-02-01" }),
      makeGoal({
        id: "a",
        priority: 1,
        closedAt: "2026-03-01",
        priorSettings: { "2026-02-01": at(2) },
      }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-02-01": at(3), "2026-03-01": at(2) },
      }),
    ];
    expect(order(goals)).toEqual(["g", "a", "b"]);
  });

  it("keeps two closed goals in order when the lower one closed first", () => {
    // A=1, G=2, B=3. G closes Feb 1 (B to 2); A closes Mar 1 (B to 1).
    const goals = [
      makeGoal({ id: "a", priority: 1, closedAt: "2026-03-01" }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "b",
        priority: 1,
        priorSettings: { "2026-02-01": at(3), "2026-03-01": at(2) },
      }),
    ];
    expect(order(goals)).toEqual(["a", "g", "b"]);
  });

  it("keeps a closed goal ahead of a goal below it closing that day", () => {
    // A=1, G=2, X=3. G closes Feb 1 (X to 2); X closes Apr 1.
    const goals = [
      makeGoal({ id: "a", priority: 1 }),
      makeGoal({ id: "g", priority: 2, closedAt: "2026-02-01" }),
      makeGoal({
        id: "x",
        priority: 2,
        closedAt: "2026-04-01",
        priorSettings: { "2026-02-01": at(3) },
      }),
    ];
    expect(order(goals, "2026-04-01", ["x"])).toEqual(["a", "g", "x"]);
  });

  it("gives tied closed goals distinct ranks", () => {
    const goals = [
      makeGoal({ id: "g", priority: 1, closedAt: "2026-02-01" }),
      makeGoal({ id: "h", priority: 1, closedAt: "2026-03-01" }),
    ];
    const ranks = ledgerReflowRecipients(goals, "2026-04-01", [], {
      funded: new Map(),
      spent: new Map([
        ["g", 100_000],
        ["h", 100_000],
      ]),
    }).map((r) => r.priority);
    expect(new Set(ranks).size).toBe(2);
  });
});
