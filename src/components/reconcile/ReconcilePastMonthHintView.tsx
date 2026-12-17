"use client";

import { RECONCILE_PAST_MONTH_HINT_VIEW_COPY as COPY } from "@/components/reconcile/ReconcilePastMonthHintView.copy";
import { currencyFormatter } from "@/lib/formatters";

export interface ReconcilePastMonthHintViewProps {
  /** Last month's value; nothing shows when there is none. */
  amount: number | undefined;
  id?: string;
}

/** A quiet note of last month's value, under an input's label. */
export function ReconcilePastMonthHintView({
  amount,
  id,
}: ReconcilePastMonthHintViewProps) {
  return amount === undefined ? null : (
    <p id={id} className="text-xs text-muted-foreground">
      {COPY.pastMonth(currencyFormatter.format(amount))}
    </p>
  );
}
