"use client";

import { useState } from "react";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { ClosedGoalNotice } from "@/components/goal-purchase/ClosedGoalNotice";
import { CloseGoalDialog } from "@/components/goal-purchase/CloseGoalDialog";
import { GOAL_PURCHASE_VIEW_COPY } from "@/components/goal-purchase/copy";
import type { PurchaseFormData } from "@/components/goal-purchase/GoalPurchaseForm";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";
import {
  GoalPurchaseHistory,
  type PurchaseExpense,
} from "@/components/goal-purchase/GoalPurchaseHistory";
import { GoalSiblingProjections } from "@/components/goal-purchase/GoalSiblingProjections";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";
import type { EditTransactionInput } from "@/components/ledger-transactions";
import {
  type EditSavingsGoalData,
  EditSavingsGoalDialog,
  GoalKindField,
  type GoalLedgerOption,
} from "@/components/savings-goals";
import {
  type FundedSavingsGoal,
  isGoalOpen,
  type SavingsGoalKind,
} from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress, isTargetAboveCashCap } from "@/lib/goal-progress";
import { purchaseCancelledOnReopen } from "@/lib/goal-reopen";

export interface GoalPurchaseViewProps {
  goal: FundedSavingsGoal;
  ledgerCashBalance: number;
  /** The ledger's cash cap: a target above it shows a warning. */
  ledgerCashCap?: number;
  ledgerName: string;
  /** Ledgers the goal can move to, its own included. */
  ledgers: GoalLedgerOption[];
  monthlyAllocation: number;
  /** Each linked expense, keyed by transaction id. */
  purchaseEntries: Partial<Record<string, PurchaseExpense>>;
  referenceDate: Date;
  /** The ledger's other open goals. */
  siblingGoals: FundedSavingsGoal[];
  onClose: () => Promise<void> | void;
  /** Deletes a purchase's ledger expense, and the purchase with it. */
  onDeletePurchase: (transactionId: string) => Promise<void>;
  onEditGoal: (id: string, data: EditSavingsGoalData) => Promise<void>;
  /** Saves a purchase's ledger expense; the purchase follows it. */
  onEditPurchase: (
    transactionId: string,
    data: EditTransactionInput,
  ) => Promise<void>;
  onKindChange: (kind: SavingsGoalKind) => Promise<void> | void;
  /**
   * Reopens the goal. For a single-purchase goal this cancels its purchase,
   * and resolves to its details, which refill the purchase form.
   */
  onReopen: () => Promise<PurchaseFormData | undefined>;
  onSubmit: (data: PurchaseFormData) => Promise<void> | void;
}

export function GoalPurchaseView({
  goal,
  ledgerCashBalance,
  ledgerCashCap,
  ledgerName,
  ledgers,
  monthlyAllocation,
  purchaseEntries,
  referenceDate,
  siblingGoals,
  onClose,
  onDeletePurchase,
  onEditGoal,
  onEditPurchase,
  onKindChange,
  onReopen,
  onSubmit,
}: GoalPurchaseViewProps) {
  const progress = computeGoalProgress(goal);
  // What reopening would cancel, as its expense recorded it.
  const toCancel = purchaseCancelledOnReopen(goal);
  const toCancelExpense =
    toCancel?.transactionId === undefined
      ? undefined
      : purchaseEntries[toCancel.transactionId];
  const isOpen = isGoalOpen(goal);
  // Bumped once a purchase is recorded, so the form starts afresh and blank.
  // Keyed on this rather than the goal's purchases, which change before the
  // save is confirmed.
  const [formKey, setFormKey] = useState(0);
  // A purchase cancelled by reopening, to record again. Page state only:
  // leaving the page drops it.
  const [draft, setDraft] = useState<PurchaseFormData | undefined>();
  const [isKindSaving, setIsKindSaving] = useState(false);
  const [kindError, setKindError] = useState<string | undefined>();

  // Remounted with the cancelled purchase, even if the goal's update
  // already showed the form.
  async function handleReopen() {
    const cancelled = await onReopen();
    if (cancelled === undefined) return;
    setDraft(cancelled);
    setFormKey((key) => key + 1);
  }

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
        <PageBreadcrumb
          ancestors={[
            { href: "/goals", label: GOAL_PURCHASE_VIEW_COPY.breadcrumbParent },
          ]}
          current={goal.name}
        />
        <h1 className="text-2xl font-semibold tracking-tight">
          {GOAL_PURCHASE_VIEW_COPY.headerPrefix} · {goal.name}
        </h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            {GOAL_PURCHASE_VIEW_COPY.headerSummary(
              ledgerName,
              currencyFormatter.format(goal.targetAmount),
            )}
            {isOpen &&
              isTargetAboveCashCap(goal.targetAmount, ledgerCashCap) && (
                <GoalCashCapWarning cashCap={ledgerCashCap} />
              )}
          </p>
          <div className="flex flex-wrap gap-2">
            {isOpen && (
              <EditSavingsGoalDialog
                goal={goal}
                ledgers={ledgers}
                showTriggerLabel
                onSave={onEditGoal}
              />
            )}
            {/* A single-purchase goal closes on its purchase. One open with
                purchases, left by older versions, can be closed by hand. */}
            {isOpen && (goal.kind === "multi" || goal.purchases.length > 0) && (
              <CloseGoalDialog
                goalName={goal.name}
                owedAmount={progress.owedAmount}
                unspentAmount={progress.fundedAvailable}
                onClose={onClose}
              />
            )}
          </div>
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
        <ClosedGoalNotice
          closedAt={goal.closedAt}
          cancelledPurchaseAmount={toCancelExpense?.amount ?? toCancel?.amount}
          onReopen={handleReopen}
        />
      )}

      <GoalPurchaseHistory
        goalName={goal.name}
        isReadOnly={!isOpen}
        ledgerCashBalance={ledgerCashBalance}
        progress={progress}
        purchaseEntries={purchaseEntries}
        purchases={goal.purchases}
        onDeletePurchase={onDeletePurchase}
        onEditPurchase={onEditPurchase}
      />

      {isOpen && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GoalPurchaseForm
            key={formKey}
            closesGoal={goal.kind === "single"}
            defaultAmount={progress.leftToSpend}
            ledgerCashBalance={ledgerCashBalance}
            ledgerName={ledgerName}
            initial={draft}
            startBlank={formKey > 0}
            onSubmit={async (data) => {
              await onSubmit(data);
              setDraft(undefined);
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
