"use client";

import { CheckIcon, CircleAlertIcon } from "lucide-react";

import { RECONCILE_FIELD_SAVE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFieldSaveView.copy";
import { SaveDotRing } from "@/components/reconcile/SaveDotRing";
import { Button } from "@/components/ui/button";
import type { FieldSave } from "@/lib/reconciliation/input-draft-status";

export interface ReconcileFieldSaveViewProps {
  /** For the input's `aria-describedby`, so it reads out how it saved. */
  id: string;
  /** The field's name, for the retry button's label. */
  label: string;
  /** Resends the month's failed edits; the failed mark is its button. */
  onRetry?: () => void;
  /** How the field's latest edit is saving; absent when it has none. */
  save?: FieldSave;
}

/**
 * The mark beside one input: a ring of dots that pulse while its edit waits to
 * be sent and chase round while it saves, "Saved" for a
 * moment once stored, or, if it couldn't be, an error mark that retries the
 * month's failed edits when pressed. It keeps its width
 * when empty, so the input never shifts. It is not a live region: the status
 * under Inputs announces a save, and a failure's toast announces that.
 */
export function ReconcileFieldSaveView({
  id,
  label,
  onRetry,
  save,
}: ReconcileFieldSaveViewProps) {
  return (
    <span
      id={id}
      className="flex w-14 shrink-0 items-center text-xs text-muted-foreground"
    >
      {(save?.state === "pending" || save?.state === "saving") && (
        // One element for both, so going from waiting to saving changes only
        // its motion.
        <SaveDotRing
          label={save.state === "pending" ? COPY.pending : COPY.saving}
          motion={save.state === "pending" ? "pulse" : "chase"}
        />
      )}
      {save?.state === "saved" && (
        // Keyed by edit, so each save starts its fade afresh.
        <span
          key={save.edit}
          className="flex animate-save-fade items-center gap-1"
        >
          <CheckIcon aria-hidden="true" className="size-3.5" />
          {COPY.saved}
        </span>
      )}
      {save?.state === "failed" && (
        <>
          <span className="sr-only">{COPY.failed}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={COPY.retry(label)}
            className="text-destructive hover:text-destructive"
            onClick={onRetry}
          >
            <CircleAlertIcon aria-hidden="true" className="size-4" />
          </Button>
        </>
      )}
    </span>
  );
}
