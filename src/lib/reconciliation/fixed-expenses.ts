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
 * The amounts, with each fixed expense at its current amount. A closed month
 * keeps the amounts it counted in its `closed` snapshot instead.
 */
export function withFixedAmounts(
  amounts: ExpenseAmounts,
  expenses: ReconciliationExpense[],
): ExpenseAmounts {
  return {
    ...amounts,
    ...Object.fromEntries(
      expenses
        .filter(hasFixedAmount)
        .map(({ id, typicalAmount }) => [id, typicalAmount]),
    ),
  };
}
