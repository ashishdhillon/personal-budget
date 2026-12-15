"use client";

import Link from "next/link";
import { useState } from "react";

import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress } from "@/lib/goal-progress";

import { CompleteGoalDialog } from "./CompleteGoalDialog";
import { GOAL_PURCHASE_VIEW_COPY } from "./copy";
import type { PurchaseFormData } from "./GoalPurchaseForm";
import { GoalPurchaseForm } from "./GoalPurchaseForm";
import type { PurchaseEntry } from "./GoalPurchaseSummary";
import { GoalPurchaseSummary } from "./GoalPurchaseSummary";
import { GoalSiblingProjections } from "./GoalSiblingProjections";

export interface GoalPurchaseViewProps {
  goal: BudgetLedgerSavingsGoal;
  ledgerCashBalance: number;
  ledgerName: string;
  monthlyAllocation: number;
  /** Each linked expense's summary and notes, keyed by transaction id. */
  purchaseEntries: Partial<Record<string, PurchaseEntry>>;
  referenceDate: Date;
  siblingGoals: BudgetLedgerSavingsGoal[];
  onComplete: () => Promise<void> | void;
  onSubmit: (data: PurchaseFormData) => Promise<void> | void;
}

export function GoalPurchaseView({
  goal,
  ledgerCashBalance,
  ledgerName,
  monthlyAllocation,
  purchaseEntries,
  referenceDate,
  siblingGoals,
  onComplete,
  onSubmit,
}: GoalPurchaseViewProps) {
  const progress = computeGoalProgress(goal);
  // Bumped once a purchase is recorded, so the form starts afresh and blank.
  // Keyed on this rather than the goal's purchases, which change before the
  // save is confirmed.
  const [formKey, setFormKey] = useState(0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/goals"
          className="mb-1 text-sm text-muted-foreground hover:underline"
        >
          {GOAL_PURCHASE_VIEW_COPY.breadcrumbParent}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          {GOAL_PURCHASE_VIEW_COPY.headerPrefix} · {goal.name}
        </h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {GOAL_PURCHASE_VIEW_COPY.headerSummary(
              ledgerName,
              currencyFormatter.format(goal.targetAmount),
            )}
          </p>
          <CompleteGoalDialog goalName={goal.name} onComplete={onComplete} />
        </div>
      </div>

      <GoalPurchaseSummary
        ledgerCashBalance={ledgerCashBalance}
        progress={progress}
        purchaseEntries={purchaseEntries}
        purchases={goal.purchases}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GoalPurchaseForm
          key={formKey}
          defaultAmount={progress.leftToSpend}
          ledgerCashBalance={ledgerCashBalance}
          ledgerName={ledgerName}
          startBlank={formKey > 0}
          onSubmit={async (data) => {
            await onSubmit(data);
            setFormKey((key) => key + 1);
          }}
        />

        <GoalSiblingProjections
          monthlyAllocation={monthlyAllocation}
          purchasedGoal={goal}
          referenceDate={referenceDate}
          siblingGoals={siblingGoals}
        />
      </div>
    </div>
  );
}
