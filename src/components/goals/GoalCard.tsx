"use client";

import Link from "next/link";

import { GOAL_CARD_COPY, GOALS_LIST_COPY } from "@/components/goals/copy";
import { GoalProgressBar } from "@/components/goals/GoalProgressBar";
import { Card } from "@/components/ui/card";
import { formatCalendarDay } from "@/lib/calendar-day";
import {
  type FundedSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress } from "@/lib/goal-progress";

export interface GoalCardProps {
  goal: FundedSavingsGoal;
  /** The goal's ledger's cash cap, if it has one. */
  ledgerCashCap?: number;
  ledgerName: string;
}

export function GoalCard({ goal, ledgerCashCap, ledgerName }: GoalCardProps) {
  const { coveredAmount, isFullyFunded, spentAmount } =
    computeGoalProgress(goal);
  const isOpen = isGoalOpen(goal);

  return (
    <Link href={`/goals/${goal.id}/purchase`} className="block">
      <Card className="flex h-full flex-col gap-3 p-4 transition-colors hover:bg-muted/50">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold tracking-widest text-muted-foreground">
            {ledgerName.toUpperCase()} {GOAL_CARD_COPY.eyebrowSeparator}{" "}
            {goal.closedAt === undefined
              ? GOAL_CARD_COPY.priorityLabel(goal.priority)
              : GOAL_CARD_COPY.closedLabel(
                  formatCalendarDay(goal.closedAt),
                ).toUpperCase()}
          </span>
          {isOpen && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {isFullyFunded
                ? GOALS_LIST_COPY.etaFunded
                : GOALS_LIST_COPY.etaPlaceholder}
            </span>
          )}
        </div>

        <p className="text-base font-semibold leading-snug">{goal.name}</p>

        {isOpen ? (
          <GoalProgressBar
            cashCap={ledgerCashCap}
            fundedAmount={coveredAmount}
            spentAmount={spentAmount}
            targetAmount={goal.targetAmount}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {GOAL_CARD_COPY.closedSpentLabel(
              currencyFormatter.format(spentAmount),
              currencyFormatter.format(goal.targetAmount),
            )}
          </p>
        )}
      </Card>
    </Link>
  );
}
