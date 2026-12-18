import { describe, expect, it } from "vitest";

import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";

function makePurchase(amount: number, id = "p1"): SavingsGoalPurchase {
  return { id, amount, date: "2026-03-09", transactionId: `txn-${id}` };
}

// Bought for $1,000 with $400 funded so far: the replay found $600 owed.
const owed = { targetAmount: 1000, fundedAmount: 400, owedAmount: 600 };

describe("computeGoalProgress — an owed goal", () => {
  it("owes what the replay found it owes", () => {
    const progress = computeGoalProgress({
      ...owed,
      purchases: [makePurchase(1000)],
    });
    expect(progress.owedAmount).toBe(600);
  });

  it("takes what it owes from the replay, not from its stored purchases", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 400,
      owedAmount: 250,
      purchases: [makePurchase(1000)],
    });
    expect(progress.owedAmount).toBe(250);
  });

  it("shows only its funding as covered", () => {
    const progress = computeGoalProgress({
      ...owed,
      purchases: [makePurchase(1000)],
    });
    expect(progress.coveredAmount).toBe(400);
  });

  it("has nothing currently funded to spend", () => {
    const progress = computeGoalProgress({
      ...owed,
      purchases: [makePurchase(1000)],
    });
    expect(progress.fundedAvailable).toBe(0);
  });

  it("reads as owed", () => {
    const progress = computeGoalProgress({
      ...owed,
      purchases: [makePurchase(1000)],
    });
    expect(progress.standing).toBe("owed");
  });

  it("reads as overspent once past its target, even while spent ahead", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 400,
      owedAmount: 1100,
      purchases: [makePurchase(1500)],
    });
    expect(progress.standing).toBe("overspent");
  });

  it("measures its progress against what it spent, past its target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 1000,
      owedAmount: 1000,
      purchases: [makePurchase(2000)],
    });
    expect(progress.fundedPercent).toBe(50);
  });

  it("never covers less than its funding while a purchase lags the replay", () => {
    // The replay already sees a $150 purchase the stored goal doesn't yet.
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 0,
      owedAmount: 150,
      purchases: [],
    });
    expect(progress.coveredAmount).toBe(0);
  });

  it("counts a purchase the replay found no debt for as covered", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 400,
      owedAmount: 0,
      purchases: [{ id: "p1", amount: 1000, date: "2026-03-09" }],
    });
    expect(progress.coveredAmount).toBe(1000);
  });

  it("reads as overspent, not owed, once repaid past its target", () => {
    const progress = computeGoalProgress({
      targetAmount: 1000,
      fundedAmount: 1500,
      owedAmount: 0,
      purchases: [makePurchase(1500)],
    });
    expect(progress.standing).toBe("overspent");
  });
});
