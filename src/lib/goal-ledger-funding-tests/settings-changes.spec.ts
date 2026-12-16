import { describe, expect, it } from "vitest";

import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  makeDeposit,
  makeExpense,
  makeGoal,
  makeGoalPurchase,
} from "@/lib/goal-ledger-funding-tests/fixtures";

describe("computeLedgerGoalFunding — settings changes", () => {
  it("splits deposits before a priority change by the old priorities", () => {
    // Swapped on 02-01: the trip came first before, the buffer after.
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "trip",
          priority: 2,
          priorSettings: {
            "2026-02-01": { priority: 1, targetAmount: 10_000 },
          },
        }),
        makeGoal({
          id: "buffer",
          priority: 1,
          priorSettings: {
            "2026-02-01": { priority: 2, targetAmount: 10_000 },
          },
        }),
      ],
      [makeDeposit("2026-01-05", 300), makeDeposit("2026-02-05", 300)],
    );
    expect(funded["trip"]).toBe(300);
  });

  it("caps a goal by the target in force on each day", () => {
    // Raised from 100 to 500 on 02-01: January's overflow stays unassigned.
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "trip",
          targetAmount: 500,
          priorSettings: { "2026-02-01": { priority: 1, targetAmount: 100 } },
        }),
      ],
      [makeDeposit("2026-01-05", 300), makeDeposit("2026-02-05", 100)],
    );
    expect(funded["trip"]).toBe(200);
  });

  it("gives a lowered target's excess to the open goals on the day it changed", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "trip",
          targetAmount: 50,
          priorSettings: { "2026-02-01": { priority: 1, targetAmount: 1000 } },
        }),
        makeGoal({ id: "buffer", priority: 2 }),
      ],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(funded).toEqual({ trip: 50, buffer: 250 });
  });

  it("refills unassigned money below zero before giving a lowered target's excess on", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "trip",
          targetAmount: 50,
          priorSettings: { "2026-02-01": { priority: 1, targetAmount: 1000 } },
        }),
        makeGoal({ id: "buffer", priority: 2 }),
      ],
      [makeDeposit("2026-01-05", 300), makeExpense("2026-01-10", 100)],
    );
    expect(funded["buffer"]).toBe(150);
  });

  it("keeps what a lowered-target goal already spent", () => {
    const { funded } = computeLedgerGoalFunding(
      [
        makeGoal({
          id: "trip",
          targetAmount: 50,
          priorSettings: { "2026-02-01": { priority: 1, targetAmount: 1000 } },
        }),
      ],
      [
        makeDeposit("2026-01-05", 300),
        makeGoalPurchase("trip", "2026-01-10", 120),
      ],
    );
    expect(funded["trip"]).toBe(120);
  });
});
