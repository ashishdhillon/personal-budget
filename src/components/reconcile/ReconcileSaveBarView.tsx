"use client";

import { Button } from "@/components/ui/button";

import { RECONCILE_SAVE_BAR_VIEW_COPY as COPY } from "./ReconcileSaveBarView.copy";

export interface ReconcileSaveBarViewProps {
  /**
   * The current month's entries are unchanged, but today's setup gives a
   * different result or fixed amounts, so saving would update it. Not an
   * unsaved change.
   */
  canUpdateResult?: boolean;
  /**
   * The entered values differ from the saved month's, or a never-saved month
   * has values entered. A result that would differ today doesn't count.
   */
  hasUnsavedChanges?: boolean;
  /** Every value is entered, so a save includes the result. */
  isComplete?: boolean;
  isSaving?: boolean;
  /**
   * The month was saved without a result and its entries are unchanged, but a
   * result can now be computed, so saving would store one.
   */
  resultNowAvailable?: boolean;
  onSave: () => void;
  saveFailed?: boolean;
  /** When the month was last saved; absent if it never was. */
  savedAt?: Date;
}

const savedAtFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function ReconcileSaveBarView({
  canUpdateResult = false,
  hasUnsavedChanges = false,
  isComplete = false,
  isSaving = false,
  onSave,
  resultNowAvailable = false,
  saveFailed = false,
  savedAt,
}: ReconcileSaveBarViewProps) {
  const status = isSaving
    ? COPY.saving
    : resultNowAvailable
      ? COPY.resultNowAvailable
      : hasUnsavedChanges
        ? COPY.unsavedChanges
        : savedAt !== undefined
          ? COPY.saved(savedAtFormat.format(savedAt))
          : COPY.notSaved;

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p role="status" className="text-sm font-medium">
          {status}
        </p>
        {!isComplete && (
          <p className="text-sm text-muted-foreground">{COPY.incompleteNote}</p>
        )}
        {saveFailed && !isSaving && (
          <p role="alert" className="text-sm text-destructive">
            {COPY.saveError}
          </p>
        )}
      </div>
      <Button
        type="button"
        disabled={
          isSaving ||
          !(hasUnsavedChanges || resultNowAvailable || canUpdateResult)
        }
        onClick={onSave}
      >
        {COPY.save}
      </Button>
    </div>
  );
}
