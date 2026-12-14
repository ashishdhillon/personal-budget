"use client";

import { Button } from "@/components/ui/button";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { currencyFormatter } from "@/lib/formatters";

import { EXPENSES_VIEW_COPY } from "./ExpensesView.copy";
import { EXPENSE_TYPE_COPY } from "./ExpenseType.copy";

export interface ExpensesViewProps {
  expenses: ReconciliationExpense[];
  /** The expenses failed to load. */
  hasError?: boolean;
  /** The expenses are still loading. */
  isLoading?: boolean;
  onAddExpense: () => void;
  onDeleteExpense: (expense: ReconciliationExpense) => void;
  onEditExpense: (expense: ReconciliationExpense) => void;
}

export function ExpensesView({
  expenses,
  hasError = false,
  isLoading = false,
  onAddExpense,
  onDeleteExpense,
  onEditExpense,
}: ExpensesViewProps) {
  const isReady = !isLoading && !hasError;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">
          {EXPENSES_VIEW_COPY.title}
        </h1>
        <Button type="button" onClick={onAddExpense}>
          {EXPENSES_VIEW_COPY.addExpenseButton}
        </Button>
      </div>

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {EXPENSES_VIEW_COPY.loadError}
        </p>
      )}

      {isLoading && !hasError && (
        <p className="text-sm text-muted-foreground">
          {EXPENSES_VIEW_COPY.loading}
        </p>
      )}

      {isReady && expenses.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {EXPENSES_VIEW_COPY.emptyState}
        </p>
      )}

      {isReady && expenses.length > 0 && (
        <ul
          aria-label={EXPENSES_VIEW_COPY.title}
          className="divide-y rounded-lg border"
        >
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium break-words">{expense.name}</span>
                <span className="text-xs text-muted-foreground">
                  {EXPENSES_VIEW_COPY.expenseDetail(
                    EXPENSE_TYPE_COPY.labels[expense.type],
                    currencyFormatter.format(expense.typicalAmount),
                  )}
                </span>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={EXPENSES_VIEW_COPY.editAriaLabel(expense.name)}
                  onClick={() => {
                    onEditExpense(expense);
                  }}
                >
                  {EXPENSES_VIEW_COPY.editButton}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={EXPENSES_VIEW_COPY.deleteAriaLabel(expense.name)}
                  onClick={() => {
                    onDeleteExpense(expense);
                  }}
                >
                  {EXPENSES_VIEW_COPY.deleteButton}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
