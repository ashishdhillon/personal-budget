"use client";

import { Button } from "@/components/ui/button";
import { dateTimeFormatter } from "@/lib/formatters";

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
  /** The user has to choose which values to keep before saving. */
  mustChoose?: boolean;
  /**
   * The month was saved with a result, but its edited values give none, so
   * saving them would remove it.
   */
  removesResult?: boolean;
  /**
   * The month was saved without a result and its entries are unchanged, but a
   * result can now be computed, so saving would store one.
   */
  resultNowAvailable?: boolean;
  onSave: () => void;
  /** The last save was refused: the month had been saved again meanwhile. */
  saveConflicted?: boolean;
  saveFailed?: boolean;
  /** When the month was last saved; absent if it never was. */
  savedAt?: Date;
}

export function ReconcileSaveBarView({
  canUpdateResult = false,
  hasUnsavedChanges = false,
  isComplete = false,
  isSaving = false,
  mustChoose = false,
  onSave,
  removesResult = false,
  resultNowAvailable = false,
  saveConflicted = false,
  saveFailed = false,
  savedAt,
}: ReconcileSaveBarViewProps) {
  const canSave = hasUnsavedChanges || resultNowAvailable || canUpdateResult;
  const status = isSaving
    ? COPY.saving
    : resultNowAvailable
      ? COPY.resultNowAvailable
      : hasUnsavedChanges
        ? COPY.unsavedChanges
        : savedAt !== undefined
          ? COPY.saved(dateTimeFormatter.format(savedAt))
          : COPY.notSaved;

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p role="status" className="text-sm font-medium">
          {status}
        </p>
        <div aria-live="polite">
          {removesResult && !isSaving && !mustChoose ? (
            <p className="text-sm text-destructive">{COPY.removesResult}</p>
          ) : (
            !isComplete && (
              <p className="text-sm text-muted-foreground">
                {COPY.incompleteNote}
              </p>
            )
          )}
        </div>
        {saveFailed && canSave && !isSaving && (
          <p role="alert" className="text-sm text-destructive">
            {COPY.saveError}
          </p>
        )}
        {saveConflicted && !mustChoose && !isSaving && (
          <p role="alert" className="text-sm text-destructive">
            {COPY.saveConflict}
          </p>
        )}
      </div>
      <Button
        type="button"
        disabled={isSaving || mustChoose || !canSave}
        onClick={onSave}
      >
        {COPY.save}
      </Button>
    </div>
  );
}
