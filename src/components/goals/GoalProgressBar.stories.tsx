import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalProgressBar } from "@/components/goals/GoalProgressBar";
import { computeGoalProgress } from "@/lib/goal-progress";

const meta: Meta<typeof GoalProgressBar> = {
  component: GoalProgressBar,
  title: "Goals/GoalProgressBar",
};

export default meta;
type Story = StoryObj<typeof GoalProgressBar>;

function barArgs(
  fundedAmount: number,
  spentAmount: number,
  targetAmount: number,
) {
  const purchases =
    spentAmount > 0
      ? [{ amount: spentAmount, date: "2026-03-09", id: "p1" }]
      : [];
  return {
    progress: computeGoalProgress({
      fundedAmount,
      owedAmount: 0,
      purchases,
      targetAmount,
    }),
    targetAmount,
  };
}

export const Unfunded: Story = { args: barArgs(0, 0, 10000) };

export const PartiallyFunded: Story = { args: barArgs(3500, 0, 10000) };

export const MostlyFunded: Story = { args: barArgs(9200, 0, 10000) };

export const FullyFunded: Story = { args: barArgs(10000, 0, 10000) };

export const OverFunded: Story = { args: barArgs(10500, 0, 10000) };

export const NoTarget: Story = { args: barArgs(0, 0, 0) };

export const PartlySpent: Story = { args: barArgs(1200, 725.5, 3000) };

/** Purchases used up the target: "Funding target reached", in green, with no prompt to close. */
export const FullySpent: Story = { args: barArgs(3000, 3000, 3000) };

/**
 * Funded for purchases well past the target: blue past it, no red. Over
 * target in the warning colour, and "Funding target reached" in green.
 */
export const Overspent: Story = { args: barArgs(7228.96, 7228.96, 3000) };

export const SlightlyOverspent: Story = { args: barArgs(3150, 3150, 3000) };

export const TargetAboveCashCap: Story = {
  args: { ...barArgs(800, 0, 1200), cashCap: 500 },
};

function owedArgs(
  fundedAmount: number,
  spentAmount: number,
  targetAmount: number,
) {
  const purchases = [
    { amount: spentAmount, date: "2026-03-09", id: "p1", transactionId: "t1" },
  ];
  return {
    progress: computeGoalProgress({
      fundedAmount,
      owedAmount: spentAmount - fundedAmount,
      purchases,
      targetAmount,
    }),
    targetAmount,
  };
}

/** Spent ahead of its funding: later deposits fill it at its priority. */
export const Owed: Story = { args: owedArgs(400, 1000, 1000) };

/**
 * Under target and owed: $900 funded, then a $3,000 purchase against a
 * $9,000 target. Blue, then grey, then the empty track.
 */
export const OwedUnderTarget: Story = { args: owedArgs(900, 3000, 9000) };

/** Spent ahead past its target: blue, grey to the target, then red. */
export const OwedOverTarget: Story = { args: owedArgs(400, 1500, 1000) };

/** Over target and funded for all of it: blue all the way, no red. */
export const FundedOverTarget: Story = { args: owedArgs(1500, 1500, 1000) };

/** Funded past the target, $300 short of its spending: blue, then red. */
export const PartlyFundedOverTarget: Story = {
  args: owedArgs(1200, 1500, 1000),
};
