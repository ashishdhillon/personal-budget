"use client";

import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { Button } from "@/components/ui/button";
import { currencyFormatter } from "@/lib/formatters";
import { toCents } from "@/lib/reconciliation/to-cents";

export interface ReconcileFixedExpenseViewProps {
  /** The amount the month counts: the saved one or the expense's. */
  amount: number;
  /** The expense's amount today. */
  currentAmount: number;
  /** The month has been saved. */
  isSaved?: boolean;
  name: string;
  onEdit: () => void;
  /** The amount the month was saved with, if it has one. */
  savedAmount?: number;
}

function savedMonthNote(
  amount: number,
  currentAmount: number,
  savedAmount: number | undefined,
): string | undefined {
  if (savedAmount === undefined) return COPY.notSaved;
  if (toCents(savedAmount) === toCents(currentAmount)) return undefined;
  return toCents(amount) === toCents(savedAmount)
    ? COPY.expenseNow(currencyFormatter.format(currentAmount))
    : COPY.savedAs(currencyFormatter.format(savedAmount));
}

/** An expense that is the same every month: its amount, with no input. */
export function ReconcileFixedExpenseView({
  amount,
  currentAmount,
  isSaved = false,
  name,
  onEdit,
  savedAmount,
}: ReconcileFixedExpenseViewProps) {
  const note = isSaved
    ? savedMonthNote(amount, currentAmount, savedAmount)
    : undefined;

  return (
    <li className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        {note !== undefined && (
          <p className="text-xs text-muted-foreground">{note}</p>
        )}
      </div>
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
