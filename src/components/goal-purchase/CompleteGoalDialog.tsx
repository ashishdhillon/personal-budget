"use client";

import { useState } from "react";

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

import { COMPLETE_GOAL_DIALOG_COPY as COPY } from "./copy";

export interface CompleteGoalDialogProps {
  goalName: string;
  onComplete: () => Promise<void> | void;
}

/** Closes a goal without recording another purchase, after asking first. */
export function CompleteGoalDialog({
  goalName,
  onComplete,
}: CompleteGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  async function handleConfirm() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    setIsSubmitting(true);
    try {
      await onComplete();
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
