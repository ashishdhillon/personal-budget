import { EXPENSE_SUMMARY_COPY as COPY } from "@/components/expenses/ExpenseSummary/ExpenseSummary.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { currencyFormatter } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function countsAs(
  expense: ReconciliationExpense,
  cards: CreditCard[] | undefined,
): string {
  if (expense.cardId === undefined) {
    return EXPENSE_TYPE_COPY.labels[expense.type];
  }
  const card = cards?.find(({ id }) => id === expense.cardId);
  return card === undefined
    ? COPY.chargedToUnknownCard
    : COPY.chargedTo(card.name);
}

export interface ExpenseSummaryProps {
  /** Undefined until the cards load. */
  cards: CreditCard[] | undefined;
  className?: string;
  expense: ReconciliationExpense;
}

/**
 * What an expense counts toward and its typical amount. The list row and the
 * detail page both show it, so the page always has what the row has.
 */
export function ExpenseSummary({
  cards,
  className,
  expense,
}: ExpenseSummaryProps) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      {COPY.detail(
        countsAs(expense, cards),
        currencyFormatter.format(expense.typicalAmount),
      )}
    </p>
  );
}
