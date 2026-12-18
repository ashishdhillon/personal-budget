import type { ClosedMonthExpenseRow } from "@/lib/firebase/schema/closed-months";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { findEstimatedExpenseIds } from "@/lib/reconciliation/estimated-expenses";
import { withFixedAmounts } from "@/lib/reconciliation/fixed-expenses";

/**
 * Every bill that counts toward a target, at the amount it counts at: the
 * entered one, a fixed expense's own amount, or the expected amount of one
 * never entered, marked estimated.
 */
export function countedExpenses(
  expenseAmounts: Record<string, number | undefined>,
  expenses: ReconciliationExpense[],
): ClosedMonthExpenseRow[] {
  const counted = withFixedAmounts(expenseAmounts, expenses);
  const estimated = new Set(findEstimatedExpenseIds(expenseAmounts, expenses));
  return expenses
    .filter((e) => e.type !== ReconciliationExpenseType.NotSetAside)
    .map(({ id, name, typicalAmount }) => ({
      amount: counted[id] ?? typicalAmount,
      estimated: estimated.has(id),
      id,
      name,
    }));
}

/**
 * The bills a stored month counted. A closed month reads from its snapshot; an
 * open one from its stored inputs and today's `expenses`, as its close would.
 * A closed month whose snapshot can't be read has only the amounts entered for
 * it: today's expenses can't say what it counted for the rest. The /reconcile
 * hints read a month by the same rule, but only its entered amounts
 * (`pastMonthValues`).
 */
export function monthExpenses(
  {
    closed,
    closedUnreadable,
    expenseAmounts,
  }: Pick<Reconciliation, "closed" | "closedUnreadable" | "expenseAmounts">,
  expenses: ReconciliationExpense[],
): ClosedMonthExpenseRow[] {
  if (closed) return closed.expenses;
  if (closedUnreadable) {
    return expenses.flatMap(({ id, name }) => {
      const amount = expenseAmounts[id];
      return amount === undefined
        ? []
        : [{ amount, estimated: false, id, name }];
    });
  }
  return countedExpenses(expenseAmounts, expenses);
}
