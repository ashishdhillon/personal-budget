import { describe, expect, it } from "vitest";

import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import {
  computeGoalProgress,
  goalBarSegments,
  isTargetAboveCashCap,
  targetChangeOutcome,
} from "@/lib/goal-progress";

function makePurchase(amount: number, id = "p1"): SavingsGoalPurchase {
  return { id, amount, date: "2026-03-09", transactionId: `txn-${id}` };
}

describe("computeGoalProgress", () => {
  it("totals the goal's purchases as spent", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1200,
      purchases: [makePurchase(640.1, "a"), makePurchase(59.2, "b")],
    });

    expect(progress.spentAmount).toBe(699.3);
  });

  it("counts what is funded and not yet spent as still funded", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1200,
      purchases: [makePurchase(700)],
    });

    expect(progress.fundedAvailable).toBe(500);
  });

  it("leaves what is left to fund unchanged by a purchase within the funding", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1200,
      purchases: [makePurchase(700)],
    });

    expect(progress.leftToFund).toBe(1800);
  });

  it("counts a purchase beyond the funding towards the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 200,
      purchases: [makePurchase(900)],
    });

    expect(progress.leftToFund).toBe(2100);
  });

  it("has nothing still funded when more was spent than funded", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 200,
      purchases: [makePurchase(900)],
    });

    expect(progress.fundedAvailable).toBe(0);
  });
});

describe("computeGoalProgress standing", () => {
  it("is still funding below the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 400,
      purchases: [],
    });

    expect(progress.standing).toBe("funding");
  });

  it("is funded once its funding reaches the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 1000,
      purchases: [],
    });

    expect(progress.standing).toBe("funded");
  });

  it("is funded once purchases alone reach the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 0,
      purchases: [makePurchase(1000)],
    });

    expect(progress.standing).toBe("funded");
  });

  it("is funded, not overspent, when funding alone passes the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 1500,
      purchases: [makePurchase(200)],
    });

    expect(progress.standing).toBe("funded");
  });

  it("is overspent once purchases pass the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 7228.96,
      purchases: [makePurchase(5025.31, "a"), makePurchase(2203.65, "b")],
    });

    expect(progress.standing).toBe("overspent");
  });

  it("is still funding with no target and nothing spent", () => {
    const progress = computeGoalProgress({
      targetAmount: 0,
      fundedAmount: 0,
      purchases: [],
    });

    expect(progress.standing).toBe("funding");
  });
});

describe("computeGoalProgress over target", () => {
  it("is how far purchases have passed the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 7228.96,
      purchases: [makePurchase(5025.31, "a"), makePurchase(2203.65, "b")],
    });

    expect(progress.overTargetAmount).toBe(4228.96);
  });

  it("is nothing while purchases are within the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 2500,
      purchases: [makePurchase(2500)],
    });

    expect(progress.overTargetAmount).toBe(0);
  });
});

describe("computeGoalProgress fully spent", () => {
  it("is fully spent once purchases reach the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 3000,
      purchases: [makePurchase(3000)],
    });

    expect(progress.isFullySpent).toBe(true);
  });

  it("is fully spent once purchases pass the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 7228.96,
      purchases: [makePurchase(7228.96)],
    });

    expect(progress.isFullySpent).toBe(true);
  });

  it("is not fully spent below the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 3000,
      purchases: [makePurchase(2999.99)],
    });

    expect(progress.isFullySpent).toBe(false);
  });

  it("is not fully spent with nothing spent", () => {
    const progress = computeGoalProgress({
      targetAmount: 0,
      fundedAmount: 0,
      purchases: [],
    });

    expect(progress.isFullySpent).toBe(false);
  });
});

describe("computeGoalProgress funded percent", () => {
  it("is the share of the target covered, rounded down", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1000,
      purchases: [],
    });

    expect(progress.fundedPercent).toBe(33);
  });

  it("holds at 99 until the target is reached", () => {
    const progress = computeGoalProgress({
      targetAmount: 10000,
      fundedAmount: 9999.99,
      purchases: [],
    });

    expect(progress.fundedPercent).toBe(99);
  });

  it("is 100 for an overspent goal, not its share of the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 7228.96,
      purchases: [makePurchase(7228.96)],
    });

    expect(progress.fundedPercent).toBe(100);
  });

  it("is 0 with no target", () => {
    const progress = computeGoalProgress({
      targetAmount: 0,
      fundedAmount: 0,
      purchases: [],
    });

    expect(progress.fundedPercent).toBe(0);
  });
});

describe("computeGoalProgress remaining target", () => {
  it("is the target less what was spent", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1200,
      purchases: [makePurchase(700)],
    });

    expect(progress.remainingTarget).toBe(2300);
  });

  it("goes negative once spending passes the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 3000,
      purchases: [makePurchase(3150.4)],
    });

    expect(progress.remainingTarget).toBe(-150.4);
  });
});

describe("goalBarSegments", () => {
  it("shows a goal within its target as its funded percent alone", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 1200,
      purchases: [],
    });

    expect(goalBarSegments(progress, 3000)).toEqual({
      funded: 40,
      overspent: 0,
    });
  });

  it("spans an overspent goal's bar to what was spent", () => {
    const progress = computeGoalProgress({
      targetAmount: 3000,
      fundedAmount: 6000,
      purchases: [makePurchase(6000)],
    });

    expect(goalBarSegments(progress, 3000)).toEqual({
      funded: 50,
      overspent: 50,
    });
  });

  it("fills a goal with no target and purchases with the overspent segment", () => {
    const progress = computeGoalProgress({
      targetAmount: 0,
      fundedAmount: 40,
      purchases: [makePurchase(40)],
    });

    expect(goalBarSegments(progress, 0)).toEqual({ funded: 0, overspent: 100 });
  });
});

describe("targetChangeOutcome", () => {
  it("is ready to close when the purchases cover the new target", () => {
    expect(
      targetChangeOutcome(
        { fundedAmount: 900, purchases: [makePurchase(400)] },
        350,
      ),
    ).toBe("ready-to-close");
  });

  it("has excess funding when the new target is below the funding", () => {
    expect(
      targetChangeOutcome(
        { fundedAmount: 900, purchases: [makePurchase(400)] },
        800,
      ),
    ).toBe("excess-funding");
  });

  it("is neither when the new target equals the funding", () => {
    expect(
      targetChangeOutcome(
        { fundedAmount: 900, purchases: [makePurchase(400)] },
        900,
      ),
    ).toBeUndefined();
  });

  it("is neither while the new target is above the funding", () => {
    expect(
      targetChangeOutcome(
        { fundedAmount: 900, purchases: [makePurchase(400)] },
        1200,
      ),
    ).toBeUndefined();
  });

  it("is never ready to close with nothing spent", () => {
    expect(
      targetChangeOutcome({ fundedAmount: 0, purchases: [] }, 100),
    ).toBeUndefined();
  });
});

describe("isTargetAboveCashCap", () => {
  it("warns about a target above the cash cap", () => {
    expect(isTargetAboveCashCap(5001, 5000)).toBe(true);
  });

  it("doesn't warn about a target equal to the cash cap", () => {
    expect(isTargetAboveCashCap(5000, 5000)).toBe(false);
  });

  it("doesn't warn when the ledger has no cash cap", () => {
    expect(isTargetAboveCashCap(5000, undefined)).toBe(false);
  });
});
