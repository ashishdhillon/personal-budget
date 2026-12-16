"use client";

import { RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileDiscardChangesDialogView.copy";
import {
  AlertDialogBackdrop,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export interface ReconcileDiscardChangesDialogViewProps {
  /** The month with the unsaved changes, `YYYY-MM`. */
  month: string;
  onDiscard: () => void;
  onStay: () => void;
  open?: boolean;
}

/** Asks before leaving a month whose entered values aren't saved. */
export function ReconcileDiscardChangesDialogView({
  month,
  onDiscard,
  onStay,
  open = false,
}: ReconcileDiscardChangesDialogViewProps) {
  return (
    <AlertDialogRoot
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onStay();
      }}
    >
      <AlertDialogPortal>
        {/* Above the question about a newer saved copy, so it can't be answered. */}
        <AlertDialogBackdrop className="z-50" />
        <AlertDialogPopup className="w-[calc(100%-2rem)]">
          <AlertDialogTitle>{COPY.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {COPY.description(month)}
          </AlertDialogDescription>
          <div className="mt-6 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onStay}>
              {COPY.actionStay}
            </Button>
            <Button type="button" variant="destructive" onClick={onDiscard}>
              {COPY.actionDiscard}
            </Button>
          </div>
        </AlertDialogPopup>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
}
