import { describe, expect, it } from "vitest";

import { makeGoal } from "@/lib/goal-ledger-funding-tests/fixtures";
import {
  type GoalBalances,
  goalCapCents,
  ledgerReflowRecipients,
  owedCents,
} from "@/lib/goal-ledger-recipients";

function balances(
  funded: Record<string, number>,
  spent: Record<string, number> = {},
): GoalBalances {
  return {
    funded: new Map(Object.entries(funded)),
    spent: new Map(Object.entries(spent)),
  };
}

const trip = makeGoal({ id: "trip", priority: 1, targetAmount: 1000 });

describe("goalCapCents", () => {
  it("is the target while less was spent", () => {
    expect(goalCapCents(trip, "2026-01-01", 40_000)).toBe(100_000);
  });

  it("is what was spent once that is more than the target", () => {
    expect(goalCapCents(trip, "2026-01-01", 150_000)).toBe(150_000);
  });

  it("uses the target in force that day", () => {
    const changed = {
      ...trip,
      priorSettings: { "2026-02-01": { priority: 1, targetAmount: 500 } },
    };
    expect(goalCapCents(changed, "2026-01-15", 0)).toBe(50_000);
  });
});

describe("owedCents", () => {
  it("is what was spent beyond the funding", () => {
    expect(
      owedCents("trip", balances({ trip: 40_000 }, { trip: 100_000 })),
    ).toBe(60_000);
  });

  it("is 0 when the funding covers the spending", () => {
    expect(
      owedCents("trip", balances({ trip: 90_000 }, { trip: 50_000 })),
    ).toBe(0);
  });
});

describe("ledgerReflowRecipients", () => {
  it("gives an open goal room up to what it spent, past its target", () => {
    expect(
      ledgerReflowRecipients(
        [trip],
        "2026-03-01",
        [],
        balances({ trip: 40_000 }, { trip: 150_000 }),
      ),
    ).toEqual([{ id: "trip", priority: 1, roomCents: 110_000 }]);
  });

  it("gives a closed goal room for what it still owes", () => {
    expect(
      ledgerReflowRecipients(
        [{ ...trip, closedAt: "2026-02-01" }],
        "2026-03-01",
        [],
        balances({ trip: 40_000 }, { trip: 100_000 }),
      )[0]?.roomCents,
    ).toBe(60_000);
  });

  it("leaves out a closed goal that owes nothing", () => {
    expect(
      ledgerReflowRecipients(
        [{ ...trip, closedAt: "2026-02-01" }],
        "2026-03-01",
        [],
        balances({ trip: 100_000 }, { trip: 100_000 }),
      ),
    ).toEqual([]);
  });

  it("leaves out a deleted goal that still owes", () => {
    expect(
      ledgerReflowRecipients(
        [{ ...trip, closedAt: "2026-02-01", deletedAt: "2026-02-10" }],
        "2026-03-01",
        [],
        balances({ trip: 40_000 }, { trip: 100_000 }),
      ),
    ).toEqual([]);
  });

  it("leaves out a goal on the day it moves back, after its earlier record", () => {
    const left = makeGoal({
      id: "old-record",
      movedGoalId: "trip",
      closedAt: "2026-03-01",
      deletedAt: "2026-03-01",
    });
    const back = {
      ...trip,
      createdAt: "2026-03-01",
      arrivalTransferId: "transfer-2",
    };
    expect(
      ledgerReflowRecipients(
        [left, back],
        "2026-03-01",
        ["old-record"],
        balances({}),
      ).map((recipient) => recipient.id),
    ).toEqual(["old-record"]);
  });
});
