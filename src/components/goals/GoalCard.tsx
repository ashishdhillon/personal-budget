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
import { computeGoalProgress, type GoalStanding } from "@/lib/goal-progress";
import { cn } from "@/lib/utils";

const WARNING_TEXT = "font-medium text-amber-700 dark:text-amber-400";

const GOAL_CARD_STATUS: Record<GoalStanding, string> = {
  funded: GOALS_LIST_COPY.etaFunded,
  funding: GOALS_LIST_COPY.etaPlaceholder,
  overspent: GOALS_LIST_COPY.etaOverspent,
  owed: GOALS_LIST_COPY.etaOwed,
};

export interface GoalCardProps {
  goal: FundedSavingsGoal;
  /** The goal's ledger's cash cap, if it has one. */
  ledgerCashCap?: number;
  ledgerName: string;
}

export function GoalCard({ goal, ledgerCashCap, ledgerName }: GoalCardProps) {
  const progress = computeGoalProgress(goal);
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
            <span
              className={cn(
                "shrink-0 text-xs",
                progress.standing === "overspent"
                  ? WARNING_TEXT
                  : "text-muted-foreground",
              )}
            >
              {GOAL_CARD_STATUS[progress.standing]}
            </span>
          )}
        </div>

        <p className="text-base font-semibold leading-snug">{goal.name}</p>

        {isOpen ? (
          <GoalProgressBar
            cashCap={ledgerCashCap}
            progress={progress}
            targetAmount={goal.targetAmount}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {GOAL_CARD_COPY.closedSpentLabel(
              currencyFormatter.format(progress.spentAmount),
              currencyFormatter.format(goal.targetAmount),
            )}
            {progress.owedAmount > 0 && (
              <>
                {` ${GOAL_CARD_COPY.eyebrowSeparator} `}
                {GOAL_CARD_COPY.spentAheadLabel(
                  currencyFormatter.format(progress.owedAmount),
                )}
              </>
            )}
          </p>
        )}
      </Card>
    </Link>
  );
}
