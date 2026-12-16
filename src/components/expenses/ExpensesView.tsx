"use client";

import { EXPENSES_VIEW_COPY } from "@/components/expenses/ExpensesView.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import { Button } from "@/components/ui/button";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import {
  hasReplacedType,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { currencyFormatter } from "@/lib/formatters";

function countsAs(
  expense: ReconciliationExpense,
  cards: CreditCard[] | undefined,
): string {
  if (expense.cardId === undefined) {
    return EXPENSE_TYPE_COPY.labels[expense.type];
  }
  const card = cards?.find(({ id }) => id === expense.cardId);
  return card === undefined
    ? EXPENSES_VIEW_COPY.chargedToUnknownCard
    : EXPENSES_VIEW_COPY.chargedTo(card.name);
}

export interface ExpensesViewProps {
  /** Undefined until the cards load. */
  cards: CreditCard[] | undefined;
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
  cards,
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

      <p className="text-sm text-muted-foreground">
        {EXPENSES_VIEW_COPY.tagline}
      </p>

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

      {isReady && expenses.some(hasReplacedType) && (
        <p className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">
          {EXPENSES_VIEW_COPY.replacedTypeNote}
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
                    countsAs(expense, cards),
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
