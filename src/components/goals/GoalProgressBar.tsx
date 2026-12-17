"use client";

import {
  GOAL_CARD_COPY,
  GOAL_OVERSPENT_BAR_COPY,
} from "@/components/goals/copy";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";
import { InfoTooltip } from "@/components/info-tooltip";
import { Bar } from "@/components/ui/bar";
import { currencyFormatter } from "@/lib/formatters";
import {
  goalBarSegments,
  type GoalProgress,
  isTargetAboveCashCap,
} from "@/lib/goal-progress";
import { cn } from "@/lib/utils";

export interface GoalProgressBarProps {
  /** The ledger's cash cap: a target above it shows a warning. */
  cashCap?: number;
  /** The goal's figures, from `computeGoalProgress`. */
  progress: GoalProgress;
  targetAmount: number;
}

const WARNING_TEXT = "font-medium text-amber-700 dark:text-amber-400";

export function GoalProgressBar({
  cashCap,
  progress,
  targetAmount,
}: GoalProgressBarProps) {
  const {
    coveredAmount,
    fundedAvailable,
    fundedPercent,
    isFullySpent,
    leftToFund,
    overTargetAmount,
    spentAmount,
    standing,
  } = progress;
  const isOverspent = standing === "overspent";
  const segments = goalBarSegments(progress, targetAmount);
  const overTarget = currencyFormatter.format(overTargetAmount);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tabular-nums">
          {currencyFormatter.format(coveredAmount)}
        </span>
        <span className="text-sm text-muted-foreground">
          {GOAL_CARD_COPY.ofTarget(currencyFormatter.format(targetAmount))}
        </span>
        {isTargetAboveCashCap(targetAmount, cashCap) && (
          <GoalCashCapWarning cashCap={cashCap} />
        )}
      </div>

      <Bar
        value={segments.funded}
        overspent={segments.overspent}
        aria-valuetext={
          isOverspent
            ? GOAL_OVERSPENT_BAR_COPY.valueText(overTarget)
            : undefined
        }
        className="w-full"
      />

      <div className="flex items-center justify-between gap-2 text-sm">
        {isOverspent ? (
          <InfoTooltip
            label={GOAL_OVERSPENT_BAR_COPY.hint}
            variant="warning"
            className={WARNING_TEXT}
          >
            <span>{GOAL_CARD_COPY.overTargetLabel(overTarget)}</span>
          </InfoTooltip>
        ) : (
          <span className="text-muted-foreground">
            {GOAL_CARD_COPY.fundedLabel(fundedPercent)}
          </span>
        )}
        {/* An overspent goal's only status is how far it is over target. */}
        {!isOverspent && (
          <span
            className={cn(
              "text-right",
              standing === "funded"
                ? "font-medium text-green-600 dark:text-green-400"
                : "text-muted-foreground",
            )}
          >
            {isFullySpent
              ? GOAL_CARD_COPY.fullySpent
              : standing === "funded"
                ? GOAL_CARD_COPY.fullyFunded
                : GOAL_CARD_COPY.toGoLabel(
                    currencyFormatter.format(leftToFund),
                  )}
          </span>
        )}
      </div>

      {spentAmount > 0 && (
        <p className="text-xs text-muted-foreground">
          {GOAL_CARD_COPY.spentLabel(
            currencyFormatter.format(spentAmount),
            currencyFormatter.format(fundedAvailable),
          )}
        </p>
      )}
    </div>
  );
}
