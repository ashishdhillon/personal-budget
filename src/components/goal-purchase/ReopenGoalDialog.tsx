"use client";

import { useState } from "react";

import { REOPEN_GOAL_DIALOG_COPY as COPY } from "@/components/goal-purchase/copy";
import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { currencyFormatter } from "@/lib/formatters";

export interface ReopenGoalDialogProps {
  /** The purchase reopening removes from the ledger. */
  purchaseAmount: number;
  onReopen: () => Promise<void> | void;
}

/**
 * Reopens a single-purchase goal, after saying that its purchase will be
 * removed from the ledger and refilled in the purchase form.
 */
export function ReopenGoalDialog({
  purchaseAmount,
  onReopen,
}: ReopenGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  async function handleConfirm() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    setIsSubmitting(true);
    try {
      await onReopen();
      setOpen(false);
    } catch {
      setSubmitError(COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AlertDialogRoot
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSubmitting) return;
        setSubmitError(undefined);
        setOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger render={<Button type="button" variant="outline" />}>
        {COPY.triggerButton}
      </AlertDialogTrigger>
      <AlertDialogPortal>
        <AlertDialogBackdrop />
        <AlertDialogPopup>
          <AlertDialogTitle>{COPY.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {COPY.description(currencyFormatter.format(purchaseAmount))}
          </AlertDialogDescription>
          <p className="mt-3 text-sm text-muted-foreground">{COPY.draftNote}</p>
          {submitError !== undefined && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {submitError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialogClose disabled={isSubmitting}>
              {COPY.cancelButton}
            </AlertDialogClose>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                void handleConfirm();
              }}
            >
              {COPY.confirmButton}
            </Button>
          </div>
        </AlertDialogPopup>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
}
