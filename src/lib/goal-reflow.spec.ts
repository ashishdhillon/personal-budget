import { describe, expect, it } from "vitest";

import { allocateDeposit } from "@/lib/goal-allocation";
import {
  closedSince,
  isGoalOpenOn,
  type ReflowRecipient,
  reflowToLedgerGoals,
} from "@/lib/goal-reflow";

function makeRecipient(overrides: Partial<ReflowRecipient> = {}) {
  return { id: "a", priority: 1, roomCents: 100_000, ...overrides };
}

describe("reflowToLedgerGoals", () => {
  it("allocates as a deposit of the same amount would", () => {
    const recipients = [
      makeRecipient({ id: "a", priority: 1 }),
      makeRecipient({ id: "b", priority: 2 }),
      makeRecipient({ id: "c", priority: 3 }),
    ];
    expect(reflowToLedgerGoals(recipients, 50_000)).toEqual(
      allocateDeposit(recipients, 50_000),
    );
  });

  it("gives a goal no more than its room", () => {
    const result = reflowToLedgerGoals(
      [
        makeRecipient({ id: "a", priority: 1, roomCents: 5_000 }),
        makeRecipient({ id: "b", priority: 2 }),
      ],
      30_000,
    );
    expect(result).toEqual({ a: 5_000, b: 25_000 });
  });

  it("leaves out what no goal can take", () => {
    const result = reflowToLedgerGoals(
      [makeRecipient({ id: "a", roomCents: 2_000 })],
      30_000,
    );
    expect(result).toEqual({ a: 2_000 });
  });

  it("gives nothing to a goal with no room", () => {
    const result = reflowToLedgerGoals(
      [makeRecipient({ id: "a", roomCents: 0 })],
      30_000,
    );
    expect(result).toEqual({});
  });

  it("weights goals by their rank, so a gap in priorities changes nothing", () => {
    const result = reflowToLedgerGoals(
      [
        makeRecipient({ id: "a", priority: 2 }),
        makeRecipient({ id: "b", priority: 5 }),
      ],
      30_000,
    );
    expect(result).toEqual({ a: 20_000, b: 10_000 });
  });

  it("weights goals with equal priorities equally", () => {
    const result = reflowToLedgerGoals(
      [
        makeRecipient({ id: "a", priority: 1 }),
        makeRecipient({ id: "b", priority: 1 }),
      ],
      30_000,
    );
    expect(result).toEqual({ a: 15_000, b: 15_000 });
  });

  it("gives every cent when the goals can take it all", () => {
    const result = reflowToLedgerGoals(
      [
        makeRecipient({ id: "a", priority: 1 }),
        makeRecipient({ id: "b", priority: 2 }),
        makeRecipient({ id: "c", priority: 3 }),
      ],
      10_001,
    );
    const total = Object.values(result).reduce((sum, v) => sum + v, 0);
    expect(total).toBe(10_001);
  });
});

describe("isGoalOpenOn", () => {
  const goal = {
    createdAt: "2026-02-01",
    closedAt: undefined,
    closedPeriods: [{ closedAt: "2026-03-01", reopenedAt: "2026-04-01" }],
  };

  it("is closed before the day the goal was created", () => {
    expect(isGoalOpenOn(goal, "2026-01-31")).toBe(false);
  });

  it("is open from the day the goal was created", () => {
    expect(isGoalOpenOn(goal, "2026-02-01")).toBe(true);
  });

  it("is open on any day when the goal has no creation day", () => {
    expect(isGoalOpenOn({ ...goal, createdAt: undefined }, "2000-01-01")).toBe(
      true,
    );
  });

  it("is closed from the day a closed period starts", () => {
    expect(isGoalOpenOn(goal, "2026-03-01")).toBe(false);
  });

  it("is open again from the day it was reopened", () => {
    expect(isGoalOpenOn(goal, "2026-04-01")).toBe(true);
  });

  it("is closed from the day the goal closed", () => {
    expect(
      isGoalOpenOn({ ...goal, closedAt: "2026-05-01" }, "2026-05-01"),
    ).toBe(false);
  });
});

describe("reflowToLedgerGoals — ranks", () => {
  it("weights by rank order, whatever the gap between priorities", () => {
    expect(
      reflowToLedgerGoals(
        [
          { id: "second", priority: 5, roomCents: 100_000 },
          { id: "first", priority: 2, roomCents: 100_000 },
        ],
        900,
      ),
    ).toEqual({ first: 600, second: 300 });
  });
});

describe("closedSince", () => {
  const goal = {
    closedAt: "2026-05-01",
    closedPeriods: [{ closedAt: "2026-02-01", reopenedAt: "2026-03-01" }],
    deletedAt: undefined,
  };

  it("is undefined while the goal is open", () => {
    expect(closedSince(goal, "2026-01-15")).toBeUndefined();
  });

  it("is the day of the current closing once it has closed", () => {
    expect(closedSince(goal, "2026-06-01")).toBe("2026-05-01");
  });

  it("is the day of an earlier closing within its closed period", () => {
    expect(closedSince(goal, "2026-02-15")).toBe("2026-02-01");
  });

  it("is undefined from the day the goal reopened", () => {
    expect(closedSince(goal, "2026-03-01")).toBeUndefined();
  });

  it("is undefined from the day the goal was deleted", () => {
    expect(
      closedSince({ ...goal, deletedAt: "2026-05-10" }, "2026-05-10"),
    ).toBeUndefined();
  });

  it("is the closing day before the goal was deleted", () => {
    expect(
      closedSince({ ...goal, deletedAt: "2026-05-10" }, "2026-05-09"),
    ).toBe("2026-05-01");
  });
});
