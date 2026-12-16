import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { toCents } from "@/lib/reconciliation/to-cents";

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
 * month's saved ones) or, without one, at its current amount.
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

/** Whether any fixed expense's current amount isn't the one in `savedAmounts`. */
export function fixedAmountsChanged(
  savedAmounts: ExpenseAmounts,
  expenses: ReconciliationExpense[],
): boolean {
  return expenses.filter(hasFixedAmount).some(({ id, typicalAmount }) => {
    const saved = savedAmounts[id];
    return saved === undefined || toCents(saved) !== toCents(typicalAmount);
  });
}

/** The amounts the user enters, without any of a fixed expense's. */
export function withoutFixedAmounts<T extends ExpenseAmounts>(
  amounts: T,
  expenses: ReconciliationExpense[],
): T {
  const fixedIds = new Set(expenses.filter(hasFixedAmount).map(({ id }) => id));
  return Object.fromEntries(
    Object.entries(amounts).filter(([id]) => !fixedIds.has(id)),
  ) as T;
}
