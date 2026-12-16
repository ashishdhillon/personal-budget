"use client";

import { GOAL_CARD_COPY } from "@/components/goals/copy";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";
import { Bar } from "@/components/ui/bar";
import { currencyFormatter } from "@/lib/formatters";
import { isTargetAboveCashCap } from "@/lib/goal-progress";

export interface GoalProgressBarProps {
  /** The ledger's cash cap: a target above it shows a warning. */
  cashCap?: number;
  /** Funded so far, including what has been spent (see `computeGoalProgress`). */
  fundedAmount: number;
  spentAmount: number;
  targetAmount: number;
}

export function GoalProgressBar({
  cashCap,
  fundedAmount,
  spentAmount,
  targetAmount,
}: GoalProgressBarProps) {
  const isFullyFunded = targetAmount > 0 && fundedAmount >= targetAmount;
  const isFullySpent = targetAmount > 0 && spentAmount >= targetAmount;
  const progressPercent = isFullyFunded
    ? 100
    : targetAmount > 0
      ? Math.min(99, Math.floor((fundedAmount / targetAmount) * 100))
      : 0;
  const amountToGo = Math.max(0, targetAmount - fundedAmount);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tabular-nums">
          {currencyFormatter.format(fundedAmount)}
        </span>
        <span className="text-sm text-muted-foreground">
          {GOAL_CARD_COPY.ofTarget(currencyFormatter.format(targetAmount))}
        </span>
        {isTargetAboveCashCap(targetAmount, cashCap) && (
          <GoalCashCapWarning cashCap={cashCap} />
        )}
      </div>

      <Bar value={progressPercent} className="w-full" />

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {GOAL_CARD_COPY.fundedLabel(progressPercent)}
        </span>
        <span
          className={
            isFullyFunded
              ? "font-medium text-green-600 dark:text-green-400"
              : "text-muted-foreground"
          }
        >
          {isFullySpent
            ? GOAL_CARD_COPY.fullySpent
            : isFullyFunded
              ? GOAL_CARD_COPY.fullyFunded
              : GOAL_CARD_COPY.toGoLabel(currencyFormatter.format(amountToGo))}
        </span>
      </div>

      {spentAmount > 0 && (
        <p className="text-xs text-muted-foreground">
          {GOAL_CARD_COPY.spentLabel(
            currencyFormatter.format(spentAmount),
            currencyFormatter.format(Math.max(0, fundedAmount - spentAmount)),
          )}
        </p>
      )}
    </div>
  );
}
