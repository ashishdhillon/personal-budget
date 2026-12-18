"use client";

import {
  GOAL_CARD_COPY,
  GOAL_OVERSPENT_BAR_COPY,
  GOAL_OWED_COPY,
} from "@/components/goals/copy";
import { goalBarParts, goalBarSegments } from "@/components/goals/goal-bar";
import { goalBarValueText } from "@/components/goals/goal-bar-value-text";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";
import { InfoTooltip } from "@/components/info-tooltip";
import { Bar } from "@/components/ui/bar";
import { currencyFormatter } from "@/lib/formatters";
import { type GoalProgress, isTargetAboveCashCap } from "@/lib/goal-progress";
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
    owedAmount,
    spentAmount,
    standing,
  } = progress;
  const isOwed = owedAmount > 0;
  const isPastTarget = overTargetAmount > 0;
  const segments = goalBarSegments(progress, targetAmount);
  const overTarget = currencyFormatter.format(overTargetAmount);
  const parts = goalBarParts(progress, targetAmount);
  const valueText = goalBarValueText(parts, overTargetAmount);
  const spentAhead = currencyFormatter.format(owedAmount);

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
        owed={segments.owed}
        overspent={segments.owedPastTarget}
        aria-valuetext={valueText}
        className="w-full"
      />

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
        {isPastTarget && isOwed ? (
          // The overspent hint describes a funded target, which this goal
          // hasn't reached: its hint, on the right, explains the bar.
          <span className={cn(WARNING_TEXT, "whitespace-nowrap")}>
            {GOAL_CARD_COPY.overTargetLabel(overTarget)}
          </span>
        ) : isPastTarget ? (
          <InfoTooltip
            label={GOAL_OVERSPENT_BAR_COPY.hint}
            variant="warning"
            className={cn(WARNING_TEXT, "whitespace-nowrap")}
          >
            <span>{GOAL_CARD_COPY.overTargetLabel(overTarget)}</span>
          </InfoTooltip>
        ) : (
          <span className="whitespace-nowrap text-muted-foreground">
            {GOAL_CARD_COPY.fundedLabel(fundedPercent)}
          </span>
        )}
        {isOwed ? (
          <InfoTooltip
            label={GOAL_OWED_COPY.hint}
            className="ml-auto text-right text-muted-foreground"
          >
            <span>
              {parts.unfunded > 0
                ? GOAL_CARD_COPY.spentAheadToGoLabel(
                    spentAhead,
                    currencyFormatter.format(parts.unfunded),
                  )
                : GOAL_CARD_COPY.spentAheadLabel(spentAhead)}
            </span>
          </InfoTooltip>
        ) : (
          // Not spent ahead, so funding covers what was spent: purchases at
          // or past the target reached it, overspent or not.
          <span
            className={cn(
              "text-right",
              isFullySpent || standing === "funded"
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
