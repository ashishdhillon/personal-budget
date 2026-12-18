import Link from "next/link";

import { EXPENSE_DETAIL_VIEW_COPY as COPY } from "@/components/expenses/ExpenseDetailView/ExpenseDetailView.copy";
import { ExpenseNotFound } from "@/components/expenses/ExpenseDetailView/ExpenseNotFound";
import { ExpenseHistorySection } from "@/components/expenses/ExpenseHistorySection";
import { ExpenseSummary } from "@/components/expenses/ExpenseSummary";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { ExpenseHistory } from "@/lib/reconciliation/expense-history";

export interface ExpenseDetailViewProps {
  /** Undefined until the cards load. */
  cards: CreditCard[] | undefined;
  /** Undefined while loading, after a failed load, or when none has the ID. */
  expense: ReconciliationExpense | undefined;
  /** The expenses failed to load. */
  hasError?: boolean;
  /** The history failed to load. */
  hasHistoryError?: boolean;
  /** Undefined until it loads. */
  history: ExpenseHistory | undefined;
  /** The expenses are still loading. */
  isLoading?: boolean;
}

/** One recurring expense: what its list row shows, then its history. */
export function ExpenseDetailView({
  cards,
  expense,
  hasError = false,
  hasHistoryError = false,
  history,
  isLoading = false,
}: ExpenseDetailViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      {expense !== undefined && (
        <>
          <nav
            aria-label={COPY.breadcrumbLabel}
            className="text-sm text-muted-foreground"
          >
            <Link href="/expenses" className="hover:underline">
              {COPY.breadcrumbParent}
            </Link>
            {" / "}
            <span className="wrap-anywhere">{expense.name}</span>
          </nav>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
              {expense.name}
            </h1>
            <ExpenseSummary
              cards={cards}
              className="mt-1 text-sm"
              expense={expense}
            />
          </div>

          <ExpenseHistorySection
            hasError={hasHistoryError}
            history={history}
            isChargedToCard={expense.cardId !== undefined}
          />
        </>
      )}

      {expense === undefined && hasError && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.loadError}
        </p>
      )}

      {expense === undefined && !hasError && isLoading && (
        <p className="text-sm text-muted-foreground">{COPY.loading}</p>
      )}

      {expense === undefined && !hasError && !isLoading && <ExpenseNotFound />}
    </div>
  );
}
