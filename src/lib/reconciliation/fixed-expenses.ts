import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

type ExpenseAmounts = Record<string, number | undefined>;

/**
 * Whether /reconcile takes the expense's amount from the expense instead of
 * asking for it. One that isn't set aside needs no amount at all.
 */
export function hasFixedAmount(expense: ReconciliationExpense): boolean {
  return (
    expense.isFixed === true &&
    expense.type !== ReconciliationExpenseType.NotSetAside
  );
}

/**
 * The amounts, with each fixed expense at the amount in `keptAmounts` (a past
 * month's kept ones, #775) or, without one, at its current amount.
 */
export function withFixedAmounts(
  amounts: ExpenseAmounts,
  expenses: ReconciliationExpense[],
  keptAmounts: ExpenseAmounts = {},
): ExpenseAmounts {
  return {
    ...amounts,
    ...Object.fromEntries(
      expenses
        .filter(hasFixedAmount)
        .map(({ id, typicalAmount }) => [id, keptAmounts[id] ?? typicalAmount]),
    ),
  };
}
