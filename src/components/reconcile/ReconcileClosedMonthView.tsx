"use client";

import { ReconcileClosedInputsView } from "@/components/reconcile/ReconcileClosedInputsView";
import { RECONCILE_CLOSED_MONTH_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileClosedMonthView.copy";
import { ReconcileOutcomeView } from "@/components/reconcile/ReconcileOutcomeView";
import { localDateFormatter } from "@/lib/dates";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import { formatReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface ReconcileClosedMonthViewProps {
  /** The month as it closed; absent for an ended month with nothing entered. */
  closed?: ClosedMonth;
  /** The month is over, but its snapshot can't be shown: unreadable, or the server didn't close it. */
  isUnshowable?: boolean;
  /** `YYYY-MM` */
  month: string;
}

/**
 * A month that has ended, read-only: its inputs and outcome as they closed,
 * whatever has changed in the setup since.
 */
export function ReconcileClosedMonthView({
  closed,
  isUnshowable = false,
  month,
}: ReconcileClosedMonthViewProps) {
  const monthName = formatReconciliationMonth(month);
  return closed === undefined ? (
    <p className="text-sm text-muted-foreground">
      {isUnshowable
        ? COPY.unshowable(monthName)
        : COPY.nothingEntered(monthName)}
    </p>
  ) : (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">{COPY.inputsHeading}</h2>
          <p className="text-sm text-muted-foreground">
            {COPY.closedOn(localDateFormatter.format(closed.closedAt))}
          </p>
        </div>
        <ReconcileClosedInputsView closed={closed} />
      </section>
      <ReconcileOutcomeView
        accounts={closed.accounts}
        cards={closed.cards}
        holdings={closed.holdings}
        isClosed
        outcome={closed.outcome}
        posture={closed.posture}
      />
    </div>
  );
}
