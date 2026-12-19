import { describe, expect, it } from "vitest";

import { makeGoal } from "@/lib/goal-funding-tests/fixtures";
import { summarizeOpenGoals } from "@/lib/open-goals";

describe("summarizeOpenGoals", () => {
  it("leaves closed goals out", () => {
    const open = makeGoal({ id: "open" });
    const closed = makeGoal({ closedAt: "2026-02-20", id: "closed" });
    expect(summarizeOpenGoals([open, closed]).openGoals).toEqual([open]);
  });

  it("counts the goals funded in full", () => {
    const funded = makeGoal({ fundedAmount: 500, targetAmount: 500 });
    const funding = makeGoal({ fundedAmount: 100, targetAmount: 500 });
    expect(summarizeOpenGoals([funded, funding]).fullyFunded).toBe(1);
  });

  it("doesn't count an overspent goal as funded", () => {
    const overspent = makeGoal({
      fundedAmount: 600,
      purchases: [{ amount: 600, date: "2026-03-09", id: "p1" }],
      targetAmount: 500,
    });
    expect(summarizeOpenGoals([overspent]).fullyFunded).toBe(0);
  });
});
