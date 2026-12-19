"use client";

import Link from "next/link";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { ExpenseSummary } from "@/components/expenses/ExpenseSummary";
import { EXPENSES_VIEW_COPY } from "@/components/expenses/ExpensesView/ExpensesView.copy";
import { Button } from "@/components/ui/button";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import {
  hasReplacedType,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";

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
      <PageBreadcrumb current={EXPENSES_VIEW_COPY.breadcrumb} />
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
              className="relative flex items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-muted/50"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link
                  href={`/expenses/${expense.id}`}
                  className="font-medium wrap-anywhere after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                >
                  {expense.name}
                </Link>
                <ExpenseSummary cards={cards} expense={expense} />
              </div>
              {/* Above the name link, which stretches over the whole row. */}
              <div className="relative z-10 flex shrink-0 gap-2">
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
