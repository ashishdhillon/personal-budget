import { describe, expect, it } from "vitest";

import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import {
  computeGoalProgress,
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

  it("is fully funded once purchases alone reach the target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 0,
      purchases: [makePurchase(1000)],
    });

    expect(progress.isFullyFunded).toBe(true);
  });

  it("is not fully funded with no target", () => {
    const progress = computeGoalProgress({
      targetAmount: 0,
      fundedAmount: 0,
      purchases: [],
    });

    expect(progress.isFullyFunded).toBe(false);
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
