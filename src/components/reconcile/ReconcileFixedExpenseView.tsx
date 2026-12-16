"use client";

import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { Button } from "@/components/ui/button";
import { currencyFormatter } from "@/lib/formatters";

export interface ReconcileFixedExpenseViewProps {
  /** The expense's amount, which the month counts. */
  amount: number;
  name: string;
  onEdit: () => void;
}

/** An expense that is the same every month: its amount, with no input. */
export function ReconcileFixedExpenseView({
  amount,
  name,
  onEdit,
}: ReconcileFixedExpenseViewProps) {
  return (
    <li className="flex items-center gap-3">
      <p className="min-w-0 flex-1 truncate text-sm font-medium">{name}</p>
      <span className="text-sm tabular-nums">
        {currencyFormatter.format(amount)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={COPY.editAriaLabel(name)}
        onClick={onEdit}
      >
        {COPY.editButton}
      </Button>
    </li>
  );
}
