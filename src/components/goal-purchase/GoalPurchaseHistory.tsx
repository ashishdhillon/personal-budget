"use client";

import { useState } from "react";

import { GOAL_PURCHASE_HISTORY_COPY as COPY } from "@/components/goal-purchase/copy";
import type { PurchaseEntry } from "@/components/goal-purchase/GoalPurchaseRow";
import {
  GoalPurchaseSummary,
  type GoalPurchaseSummaryProps,
} from "@/components/goal-purchase/GoalPurchaseSummary";
import {
  DeleteTransactionDialog,
  EditTransactionDialog,
  type EditTransactionInput,
} from "@/components/ledger-transactions";
import type { CalendarDay } from "@/lib/calendar-day";
import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";

/** A purchase's ledger expense: the record its edits start from. */
export interface PurchaseExpense extends PurchaseEntry {
  amount: number;
  date: CalendarDay;
}

interface PurchaseSelection {
  transactionId: string;
  expense: PurchaseExpense;
}

export interface GoalPurchaseHistoryProps extends Omit<
  GoalPurchaseSummaryProps,
  "onDeletePurchase" | "onEditPurchase" | "purchaseEntries"
> {
  goalName: string;
  /**
   * Offers no edit or delete, for a closed goal: changing its purchases would
   * leave its funding out of step until it is reopened.
   */
  isReadOnly?: boolean;
  /** Each linked expense, keyed by transaction id. */
  purchaseEntries: Partial<Record<string, PurchaseExpense>>;
  /** Deletes a purchase's ledger expense, and the purchase with it. */
  onDeletePurchase: (transactionId: string) => Promise<void>;
  /** Saves a purchase's ledger expense; the purchase follows it. */
  onEditPurchase: (
    transactionId: string,
    data: EditTransactionInput,
  ) => Promise<void>;
}

/**
 * A goal's figures and purchases, where each purchase can be edited or
 * deleted. Both go through the purchase's ledger expense, so the goal and the
 * ledger always match.
 */
export function GoalPurchaseHistory({
  goalName,
  isReadOnly = false,
  purchaseEntries,
  onDeletePurchase,
  onEditPurchase,
  ...summaryProps
}: GoalPurchaseHistoryProps) {
  const [editing, setEditing] = useState<PurchaseSelection | undefined>();
  const [deleting, setDeleting] = useState<PurchaseSelection | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  // Edits start from the expense, not the goal's copy of its amount and date:
  // the expense is what the ledger counts.
  const select = (purchase: SavingsGoalPurchase) => {
    const { transactionId } = purchase;
    const expense =
      transactionId === undefined ? undefined : purchaseEntries[transactionId];
    return transactionId === undefined || expense === undefined
      ? undefined
      : { transactionId, expense };
  };

  const handleDelete = async (selection: PurchaseSelection) => {
    setDeleting(undefined);
    setDeleteError(false);
    try {
      await onDeletePurchase(selection.transactionId);
    } catch {
      setDeleteError(true);
    }
  };

  const handleEdit = async (data: EditTransactionInput) => {
    if (editing === undefined) return;
    setIsSaving(true);
    try {
      await onEditPurchase(editing.transactionId, data);
      // The user has moved on: an earlier failed delete no longer applies.
      setDeleteError(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <GoalPurchaseSummary
        {...summaryProps}
        purchaseEntries={purchaseEntries}
        onDeletePurchase={
          isReadOnly
            ? undefined
            : (purchase) => {
                setDeleting(select(purchase));
              }
        }
        onEditPurchase={
          isReadOnly
            ? undefined
            : (purchase) => {
                setEditing(select(purchase));
              }
        }
      />
      {deleteError && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.deleteError}
        </p>
      )}
      {editing !== undefined && (
        <EditTransactionDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) setEditing(undefined);
          }}
          onSubmit={handleEdit}
          isSubmitting={isSaving}
          initialDate={editing.expense.date}
          initialAmount={editing.expense.amount}
          initialDescription={editing.expense.description}
          initialNotes={editing.expense.notes}
        />
      )}
      <DeleteTransactionDialog
        goalName={goalName}
        open={deleting !== undefined}
        onConfirm={() => {
          if (deleting !== undefined) void handleDelete(deleting);
        }}
        onOpenChange={(open) => {
          if (!open) setDeleting(undefined);
        }}
      />
    </>
  );
}
