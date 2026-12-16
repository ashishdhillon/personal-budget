import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { hasFixedAmount } from "@/lib/reconciliation/fixed-expenses";

/**
 * The variable expenses with no amount entered: each counts at its expected
 * amount (`typicalAmount`) until one is. A fixed expense always has its amount,
 * and one that isn't set aside needs none.
 */
export function findEstimatedExpenseIds(
  expenseAmounts: Record<string, number | undefined>,
  expenses: ReconciliationExpense[],
): string[] {
  return expenses
    .filter(
      (e) =>
        e.type !== ReconciliationExpenseType.NotSetAside &&
        !hasFixedAmount(e) &&
        expenseAmounts[e.id] === undefined,
    )
    .map((e) => e.id);
}
