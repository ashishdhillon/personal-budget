"use client";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "@/components/ledger-transactions/copy";
import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";
import type { ClosedGoalPurchaseDelete } from "@/lib/transaction-delete";

export interface DeleteTransactionDialogProps {
  /** The goal the transaction was a purchase for, when there is one. */
  goalName?: string;
  /**
   * The kind of the goal, when it is closed: the dialog then asks what
   * becomes of it. A single-purchase goal is reopened or deleted; a
   * multi-purchase one is kept closed or reopened.
   */
  closedGoalKind?: SavingsGoalKind;
  /** Whether the transaction was a purchase for a goal since deleted. */
  isGoalDeleted?: boolean;
  open: boolean;
  /** Deletes the transaction, with what becomes of a closed goal. */
  onConfirm: (closedGoal?: ClosedGoalPurchaseDelete) => void;
  onOpenChange: (open: boolean) => void;
}

function descriptionOf(
  goalName: string | undefined,
  closedGoalKind: SavingsGoalKind | undefined,
  isGoalDeleted: boolean,
): string {
  if (goalName === undefined) {
    return isGoalDeleted
      ? COPY.deleteDeletedGoalPurchaseDescription
      : COPY.deleteConfirmDescription;
  }
  if (closedGoalKind === "single")
    return COPY.deleteClosedSingleGoalPurchaseDescription(goalName);
  if (closedGoalKind === "multi")
    return COPY.deleteClosedMultiGoalPurchaseDescription(goalName);
  return COPY.deleteGoalPurchaseDescription(goalName);
}

/**
 * Confirms deleting a transaction, naming its goal when it has one, and
 * asking what becomes of that goal when it is closed.
 */
export function DeleteTransactionDialog({
  goalName,
  closedGoalKind,
  isGoalDeleted = false,
  open,
  onConfirm,
  onOpenChange,
}: DeleteTransactionDialogProps) {
  const asksAboutGoal = goalName !== undefined && closedGoalKind !== undefined;
  return (
    <AlertDialogRoot open={open} onOpenChange={onOpenChange}>
      <AlertDialogPortal>
        <AlertDialogBackdrop />
        <AlertDialogPopup>
          <AlertDialogTitle>{COPY.deleteConfirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {descriptionOf(goalName, closedGoalKind, isGoalDeleted)}
          </AlertDialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialogClose>{COPY.deleteCancelButton}</AlertDialogClose>
            {asksAboutGoal && closedGoalKind === "multi" && (
              <Button
                variant="outline"
                onClick={() => {
                  onConfirm("keep-closed");
                }}
              >
                {COPY.deleteKeepGoalClosedButton}
              </Button>
            )}
            {asksAboutGoal && (
              <Button
                variant={closedGoalKind === "single" ? "outline" : "default"}
                onClick={() => {
                  onConfirm("reopen");
                }}
              >
                {COPY.deleteReopenGoalButton}
              </Button>
            )}
            {asksAboutGoal && closedGoalKind === "single" && (
              <Button
                variant="destructive"
                onClick={() => {
                  onConfirm("delete-goal");
                }}
              >
                {COPY.deleteGoalButton}
              </Button>
            )}
            {!asksAboutGoal && (
              <Button
                variant="destructive"
                onClick={() => {
                  onConfirm();
                }}
              >
                {COPY.deleteConfirmButton}
              </Button>
            )}
          </div>
        </AlertDialogPopup>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
}
