"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { GOAL_CARD_COPY, GOALS_LIST_COPY } from "@/components/goals/copy";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress } from "@/lib/goal-progress";
import { summarizeOpenGoals } from "@/lib/open-goals";

export interface GoalsCardProps {
  goals: FundedSavingsGoal[];
  status: DashboardCardStatus;
}

/**
 * The open goals, and any of them over its target. Spending ahead of a goal's
 * funding is normal, so it isn't called out.
 */
export function GoalsCard({ goals, status }: GoalsCardProps) {
  const { fullyFunded, openGoals } = summarizeOpenGoals(goals);
  const overTarget = openGoals
    .map((goal) => ({
      goal,
      amount: computeGoalProgress(goal).overTargetAmount,
    }))
    .filter(({ amount }) => amount > 0);
  const isEmpty = openGoals.length === 0;

  return (
    <DashboardCard
      detail={
        isEmpty
          ? COPY.noOpenGoals
          : GOALS_LIST_COPY.fullyFundedCount(fullyFunded)
      }
      figure={isEmpty ? undefined : GOALS_LIST_COPY.goalCount(openGoals.length)}
      href="/goals"
      status={status}
      title={APP_SHELL_COPY.linkGoals}
    >
      {overTarget.length > 0 && (
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {overTarget.map(({ amount, goal }) => (
            <li key={goal.id} className="flex flex-wrap gap-x-2">
              <span className="min-w-0 break-words">{goal.name}</span>
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {GOAL_CARD_COPY.overTargetLabel(
                  currencyFormatter.format(amount),
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
