"use client";

import { useRef, useState } from "react";

import { SAVINGS_GOAL_LIST_COPY } from "@/components/savings-goals/copy";
import { SavingsGoalListItem } from "@/components/savings-goals/SavingsGoalListItem";
import { Card } from "@/components/ui/card";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

export interface SavingsGoalListViewProps {
  /** The ledger's cash cap: targets above it show a warning. */
  cashCap?: number;
  goals: FundedSavingsGoal[];
  onDelete: (id: string) => void;
  onEdit: (
    id: string,
    data: { name: string; targetAmount: number },
  ) => Promise<void>;
  onReorder: (goalId: string, swapWithId: string) => Promise<void>;
}

export function SavingsGoalListView({
  cashCap,
  goals,
  onDelete,
  onEdit,
  onReorder,
}: SavingsGoalListViewProps) {
  const sorted = [...goals].sort((a, b) => a.priority - b.priority);
  // One swap at a time (#864). While a swap saves, the rows still show the
  // old order, so a second move would undo it or swap with a stale
  // neighbour. Every goal's move items are disabled until it settles. The
  // ref turns away a second click even before the disabled state renders.
  const reorderSavingRef = useRef(false);
  const [reorderSaving, setReorderSaving] = useState(false);

  async function handleReorder(goalId: string, swapWithId: string) {
    if (reorderSavingRef.current) return;
    reorderSavingRef.current = true;
    setReorderSaving(true);
    try {
      await onReorder(goalId, swapWithId);
    } finally {
      reorderSavingRef.current = false;
      setReorderSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold tracking-tight">
        {SAVINGS_GOAL_LIST_COPY.title}
      </h2>
      {sorted.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          {SAVINGS_GOAL_LIST_COPY.emptyStateMessage}
        </p>
      ) : (
        // On the ledger page the goals sit in a 360px column, narrower than
        // the table, so it scrolls inside its card like the transactions do.
        // The actions column stays pinned to the card's right edge, so edit
        // and the menu show without scrolling (#826). The card is a size
        // container, so the # column follows the card's width, not the
        // viewport's.
        <Card className="@container overflow-hidden">
          <div className="relative overflow-x-auto" data-goals-scroller>
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <th className="hidden px-3 py-3 @xl:px-4 text-center @xl:table-cell">
                    {SAVINGS_GOAL_LIST_COPY.columnPriority}
                  </th>
                  <th className="px-3 py-3 @xl:px-4">
                    {SAVINGS_GOAL_LIST_COPY.columnName}
                  </th>
                  <th className="px-3 py-3 @xl:px-4 text-right">
                    {SAVINGS_GOAL_LIST_COPY.columnFunded}
                  </th>
                  <th className="px-3 py-3 @xl:px-4">
                    {SAVINGS_GOAL_LIST_COPY.columnProgress}
                  </th>
                  {/* Target comes last: what a goal has and how far along it
                      is matter most (#826 UAT). */}
                  <th className="px-3 py-3 @xl:px-4 text-right">
                    {SAVINGS_GOAL_LIST_COPY.columnTarget}
                  </th>
                  {/* The actions take no column width with a pointer that can
                      hover: they float over the row's end (#826 UAT). So the
                      heading is for screen readers only. On touch screens it
                      tops the narrow menu column, opaque so scrolled cells
                      don't show through. */}
                  <th className="sticky right-0 bg-card bg-linear-to-r from-muted/50 to-muted/50 p-0 shadow-[-6px_0_6px_-6px_rgb(0_0_0/0.2)] [@media(hover:hover)]:w-0 [@media(hover:hover)]:bg-none [@media(hover:hover)]:bg-transparent [@media(hover:hover)]:shadow-none">
                    <span className="sr-only">
                      {SAVINGS_GOAL_LIST_COPY.columnActions}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((goal, index) => {
                  const isFirst = index === 0;
                  const isLast = index === sorted.length - 1;
                  const prevGoal = isFirst ? undefined : sorted[index - 1];
                  const nextGoal = isLast ? undefined : sorted[index + 1];

                  return (
                    <SavingsGoalListItem
                      key={goal.id}
                      cashCap={cashCap}
                      goal={goal}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      onReorder={handleReorder}
                      reorderDisabled={reorderSaving}
                      isFirst={isFirst}
                      isLast={isLast}
                      prevGoalId={prevGoal?.id}
                      nextGoalId={nextGoal?.id}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
