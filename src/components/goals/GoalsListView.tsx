"use client";

import { GOALS_LIST_COPY } from "@/components/goals/copy";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalsLedgerFilterNotice } from "@/components/goals/GoalsLedgerFilterNotice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsList, TabsPanel, TabsRoot, TabsTab } from "@/components/ui/tabs";
import {
  type FundedSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";

export interface GoalsListViewProps {
  goals: FundedSavingsGoal[];
  /** Each ledger's cash cap, by ledger id; a ledger without one is absent. */
  ledgerCashCaps?: Record<string, number>;
  ledgerNames: Record<string, string>;
  isLoading: boolean;
  error?: Error;
  /** Show only this ledger's goals, as `/goals?ledger=<id>` asks (#869). */
  ledgerFilter?: string;
}

interface GoalGridProps {
  emptyMessage: string;
  goals: FundedSavingsGoal[];
  ledgerCashCaps: Record<string, number>;
  ledgerNames: Record<string, string>;
}

function GoalGrid({
  emptyMessage,
  goals,
  ledgerCashCaps,
  ledgerNames,
}: GoalGridProps) {
  return goals.length === 0 ? (
    <p className="py-12 text-center text-muted-foreground">{emptyMessage}</p>
  ) : (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {goals.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          ledgerCashCap={ledgerCashCaps[goal.ledgerId]}
          ledgerName={ledgerNames[goal.ledgerId] ?? goal.ledgerId}
        />
      ))}
    </div>
  );
}

export function GoalsListView({
  goals,
  ledgerCashCaps = {},
  ledgerNames,
  isLoading,
  error,
  ledgerFilter,
}: GoalsListViewProps) {
  const shownGoals =
    ledgerFilter === undefined
      ? goals
      : goals.filter((goal) => goal.ledgerId === ledgerFilter);
  const openGoals = shownGoals.filter(isGoalOpen);
  // Most recently closed first.
  const closedGoals = shownGoals
    .filter((g) => !isGoalOpen(g))
    .sort((a, b) => (b.closedAt ?? "").localeCompare(a.closedAt ?? ""));
  // An overspent goal is covered in full too, but it isn't counted as funded.
  const fullyFunded = openGoals.filter(
    (g) => computeGoalProgress(g).standing === "funded",
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {GOALS_LIST_COPY.title}
          </h1>
          {!isLoading && error === undefined && (
            <p className="text-sm text-muted-foreground">
              {GOALS_LIST_COPY.goalCount(openGoals.length)}
              {" · "}
              {GOALS_LIST_COPY.fullyFundedCount(fullyFunded)}
              {" · "}
              {GOALS_LIST_COPY.zipfProgress}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="text-muted-foreground"
          >
            {GOALS_LIST_COPY.sortByPriority}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="text-muted-foreground"
          >
            {GOALS_LIST_COPY.sortByLedger}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="text-muted-foreground"
          >
            {GOALS_LIST_COPY.sortByEta}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="font-medium text-primary"
          >
            {GOALS_LIST_COPY.newGoalButton}
          </Button>
        </div>
      </div>

      {ledgerFilter !== undefined && (
        <GoalsLedgerFilterNotice
          // Own keys only, so `?ledger=constructor` names no ledger.
          ledgerName={
            Object.hasOwn(ledgerNames, ledgerFilter)
              ? ledgerNames[ledgerFilter]
              : undefined
          }
        />
      )}

      {error !== undefined ? (
        <p className="py-12 text-center text-destructive">
          {GOALS_LIST_COPY.errorMessage}
        </p>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card className="h-40 p-4">
            <Skeleton className="h-full w-full" />
          </Card>
          <Card className="h-40 p-4">
            <Skeleton className="h-full w-full" />
          </Card>
        </div>
      ) : (
        <TabsRoot defaultValue="open" className="flex flex-col gap-4">
          <TabsList>
            <TabsTab value="open">
              {GOALS_LIST_COPY.openTab(openGoals.length)}
            </TabsTab>
            <TabsTab value="completed">
              {GOALS_LIST_COPY.completedTab(closedGoals.length)}
            </TabsTab>
          </TabsList>
          <TabsPanel value="open">
            <GoalGrid
              emptyMessage={
                ledgerFilter === undefined
                  ? GOALS_LIST_COPY.emptyStateMessage
                  : GOALS_LIST_COPY.filterEmptyMessage
              }
              goals={openGoals}
              ledgerCashCaps={ledgerCashCaps}
              ledgerNames={ledgerNames}
            />
          </TabsPanel>
          <TabsPanel value="completed">
            <GoalGrid
              emptyMessage={GOALS_LIST_COPY.completedEmptyMessage}
              goals={closedGoals}
              ledgerCashCaps={ledgerCashCaps}
              ledgerNames={ledgerNames}
            />
          </TabsPanel>
        </TabsRoot>
      )}
    </div>
  );
}
