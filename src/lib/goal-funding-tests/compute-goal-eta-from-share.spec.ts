import { describe, expect, it } from "vitest";

import {
  computeGoalEta,
  computeGoalEtaFromShare,
  computeZipfShares,
} from "@/lib/goal-funding";
import { makeGoal, REF_DATE } from "@/lib/goal-funding-tests/fixtures";

describe("computeGoalEtaFromShare", () => {
  describe("returns undefined when there is no allocation or goal is funded", () => {
    it("returns undefined when monthlyAllocation is 0", () => {
      const goal = makeGoal({ targetAmount: 1000, fundedAmount: 0 });
      expect(computeGoalEtaFromShare(goal, 1, 0, REF_DATE)).toBeUndefined();
    });

    it("returns undefined when the goal is already fully funded", () => {
      const goal = makeGoal({ targetAmount: 1000, fundedAmount: 1000 });
      expect(computeGoalEtaFromShare(goal, 1, 500, REF_DATE)).toBeUndefined();
    });

    it("returns undefined when the Zipf share is 0", () => {
      const goal = makeGoal({ targetAmount: 1000, fundedAmount: 0 });
      expect(computeGoalEtaFromShare(goal, 0, 500, REF_DATE)).toBeUndefined();
    });
  });

  describe("computes the same ETA as computeGoalEta given the matching share", () => {
    it("produces the same date for a single goal with share 1.0", () => {
      const goal = makeGoal({
        targetAmount: 1000,
        fundedAmount: 0,
        priority: 1,
      });
      const etaFromShare = computeGoalEtaFromShare(goal, 1.0, 500, REF_DATE);
      const etaDirect = computeGoalEta(goal, [goal], 500, REF_DATE);
      expect(etaFromShare?.getTime()).toBe(etaDirect?.getTime());
    });

    it("produces the same date for a priority-1 goal in a two-goal set", () => {
      const goal1 = makeGoal({ id: "g1", priority: 1, targetAmount: 600 });
      const goal2 = makeGoal({ id: "g2", priority: 2, targetAmount: 600 });
      const allGoals = [goal1, goal2];
      const shares = computeZipfShares(allGoals);

      const etaFromShare = computeGoalEtaFromShare(
        goal1,
        shares.get("g1") ?? 0,
        900,
        REF_DATE,
      );
      const etaDirect = computeGoalEta(goal1, allGoals, 900, REF_DATE);
      expect(etaFromShare?.getTime()).toBe(etaDirect?.getTime());
    });
  });

  describe("counts purchases already made on the goal", () => {
    it("projects the same ETA after a purchase within the funding", () => {
      const before = makeGoal({ targetAmount: 3000, fundedAmount: 1200 });
      const after = makeGoal({
        targetAmount: 3000,
        fundedAmount: 1200,
        purchases: [{ id: "p1", amount: 640, date: "2025-05-20" }],
      });
      expect(computeGoalEtaFromShare(after, 1, 300, REF_DATE)?.getTime()).toBe(
        computeGoalEtaFromShare(before, 1, 300, REF_DATE)?.getTime(),
      );
    });

    it("projects from what is left once purchases pass the funding", () => {
      // 900 spent of a 3000 target leaves 2100: 7 months at 300 a month.
      const goal = makeGoal({
        targetAmount: 3000,
        fundedAmount: 200,
        purchases: [{ id: "p1", amount: 900, date: "2025-05-20" }],
      });
      expect(computeGoalEtaFromShare(goal, 1, 300, REF_DATE)).toEqual(
        new Date(2026, 0, 1),
      );
    });
  });
});
