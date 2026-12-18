"use client";

import { useState } from "react";

import { CLOSE_GOAL_DIALOG_COPY as COPY } from "@/components/goal-purchase/copy";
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

export interface CloseGoalDialogProps {
  goalName: string;
  /** What the goal owes for its purchases, still repaid once it closes. */
  owedAmount: number;
  /** Funding the goal has not spent, which closing gives to other goals. */
  unspentAmount: number;
  onClose: () => Promise<void> | void;
}

/** Closes a goal without recording another purchase, after asking first. */
export function CloseGoalDialog({
  goalName,
  owedAmount,
  unspentAmount,
  onClose,
}: CloseGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  async function handleConfirm() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    setIsSubmitting(true);
    try {
      await onClose();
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
            {COPY.description(goalName)}
            {unspentAmount > 0 &&
              ` ${COPY.releasedFunding(currencyFormatter.format(unspentAmount))}`}
            {owedAmount > 0 &&
              ` ${COPY.owedFunding(currencyFormatter.format(owedAmount))}`}
          </AlertDialogDescription>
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
