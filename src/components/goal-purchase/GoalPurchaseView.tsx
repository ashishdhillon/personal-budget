"use client";

import Link from "next/link";
import { useState } from "react";

import { ClosedGoalNotice } from "@/components/goal-purchase/ClosedGoalNotice";
import { CloseGoalDialog } from "@/components/goal-purchase/CloseGoalDialog";
import { GOAL_PURCHASE_VIEW_COPY } from "@/components/goal-purchase/copy";
import type { PurchaseFormData } from "@/components/goal-purchase/GoalPurchaseForm";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";
import type { PurchaseEntry } from "@/components/goal-purchase/GoalPurchaseSummary";
import { GoalPurchaseSummary } from "@/components/goal-purchase/GoalPurchaseSummary";
import { GoalSiblingProjections } from "@/components/goal-purchase/GoalSiblingProjections";
import { GoalKindField } from "@/components/savings-goals";
import {
  type BudgetLedgerSavingsGoal,
  isGoalOpen,
  type SavingsGoalKind,
} from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress } from "@/lib/goal-progress";

export interface GoalPurchaseViewProps {
  goal: BudgetLedgerSavingsGoal;
  ledgerCashBalance: number;
  ledgerName: string;
  monthlyAllocation: number;
  /** Each linked expense's summary and notes, keyed by transaction id. */
  purchaseEntries: Partial<Record<string, PurchaseEntry>>;
  referenceDate: Date;
  /** The ledger's other open goals. */
  siblingGoals: BudgetLedgerSavingsGoal[];
  onClose: () => Promise<void> | void;
  onKindChange: (kind: SavingsGoalKind) => Promise<void> | void;
  onReopen: () => Promise<void> | void;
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
  onClose,
  onKindChange,
  onReopen,
  onSubmit,
}: GoalPurchaseViewProps) {
  const progress = computeGoalProgress(goal);
  const isOpen = isGoalOpen(goal);
  // Bumped once a purchase is recorded, so the form starts afresh and blank.
  // Keyed on this rather than the goal's purchases, which change before the
  // save is confirmed.
  const [formKey, setFormKey] = useState(0);
  const [isKindSaving, setIsKindSaving] = useState(false);
  const [kindError, setKindError] = useState<string | undefined>();

  async function handleKindChange(kind: SavingsGoalKind) {
    setKindError(undefined);
    setIsKindSaving(true);
    try {
      await onKindChange(kind);
    } catch {
      setKindError(GOAL_PURCHASE_VIEW_COPY.kindError);
    } finally {
      setIsKindSaving(false);
    }
  }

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
          {/* A single-purchase goal closes on its purchase; once reopened
              with purchases, it can also be closed by hand. */}
          {isOpen && (goal.kind === "multi" || goal.purchases.length > 0) && (
            <CloseGoalDialog
              goalName={goal.name}
              unspentAmount={progress.fundedAvailable}
              onClose={onClose}
            />
          )}
        </div>
      </div>

      <div className="max-w-xs">
        <GoalKindField
          id="goal-kind"
          value={goal.kind}
          disabled={isKindSaving}
          singleLocked={goal.kind === "multi" && goal.purchases.length > 0}
          onChange={(kind) => {
            void handleKindChange(kind);
          }}
        />
        {kindError !== undefined && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {kindError}
          </p>
        )}
      </div>

      {!isOpen && goal.closedAt !== undefined && (
        <ClosedGoalNotice closedAt={goal.closedAt} onReopen={onReopen} />
      )}

      <GoalPurchaseSummary
        ledgerCashBalance={ledgerCashBalance}
        progress={progress}
        purchaseEntries={purchaseEntries}
        purchases={goal.purchases}
      />

      {isOpen && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GoalPurchaseForm
            key={formKey}
            closesGoal={goal.kind === "single"}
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
      )}
    </div>
  );
}
