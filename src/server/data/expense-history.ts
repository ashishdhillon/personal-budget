import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  buildExpenseHistory,
  type ExpenseHistory,
  expenseHistoryStart,
} from "@/lib/reconciliation/expense-history";
import { closeEndedMonths } from "@/server/data/close-months";
import { getReconciliationSetup } from "@/server/data/reconciliation-setup";
import { listReconciliations } from "@/server/data/reconciliations";

export interface ExpenseHistoryRead extends ExpenseHistory {
  expense: ReconciliationExpense;
}

/**
 * What an expense cost in each of the 12 months ending with `lastMonth` (a
 * validated `YYYY-MM`), or `undefined` if there is no such expense. Like every
 * read of a month, it first closes each month that has ended by `now`.
 * `GET /api/reconciliation-expenses/{id}/history` and the `get_expense_history`
 * MCP tool both answer with this, so the two can't drift apart.
 */
export async function readExpenseHistory(
  uid: string,
  expenseId: string,
  lastMonth: string,
  now: Date,
): Promise<ExpenseHistoryRead | undefined> {
  await closeEndedMonths(uid, now);
  const [{ expenses }, reconciliations] = await Promise.all([
    getReconciliationSetup(uid),
    listReconciliations(uid, expenseHistoryStart(lastMonth), lastMonth),
  ]);
  const expense = expenses.find(({ id }) => id === expenseId);
  return (
    expense && {
      expense,
      ...buildExpenseHistory(expense, reconciliations, lastMonth),
    }
  );
}
