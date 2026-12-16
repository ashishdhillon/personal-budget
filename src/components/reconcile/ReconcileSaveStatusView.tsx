"use client";

import { RECONCILE_SAVE_STATUS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSaveStatusView.copy";
import { dateTimeFormatter } from "@/lib/dates";
import type { SaveStatus } from "@/lib/reconciliation/input-drafts";

export interface ReconcileSaveStatusViewProps {
  status: SaveStatus;
  /** When an input of the month was last saved; absent if none has been. */
  updatedAt?: Date;
}

/**
 * The quiet line under Inputs: when the month's inputs were last updated. The
 * marks beside the inputs show each save, so the save under way is announced
 * here for screen readers only; a failure has its own toast.
 */
export function ReconcileSaveStatusView({
  status,
  updatedAt,
}: ReconcileSaveStatusViewProps) {
  return (
    <div className="text-sm text-muted-foreground">
      <p role="status" className="sr-only">
        {status === "saving"
          ? COPY.saving
          : status === "saved"
            ? COPY.saved
            : undefined}
      </p>
      <p>
        {updatedAt === undefined
          ? COPY.notEntered
          : COPY.lastUpdated(dateTimeFormatter.format(updatedAt))}
      </p>
    </div>
  );
}
