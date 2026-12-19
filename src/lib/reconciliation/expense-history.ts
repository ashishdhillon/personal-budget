import { shiftIsoMonth } from "@/lib/dates";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { monthExpenses } from "@/lib/reconciliation/counted-expenses";
import { toCents } from "@/lib/reconciliation/to-cents";

/** How many months an expense's history covers. */
export const EXPENSE_HISTORY_MONTHS = 12;

export interface ExpenseHistoryMonth {
  /** Absent if the month has no reconciliation, or didn't count the expense. */
  amount?: number;
  /** No amount was entered, so the month counted the expected amount. */
  estimated: boolean;
  /** `YYYY-MM` */
  month: string;
  /** The name the month has for the expense, when it isn't today's. */
  recordedName?: string;
}

export interface ExpenseHistory {
  /** The mean of the amounts that weren't estimated; absent if there are none. */
  average?: number;
  /** One per month, newest first. */
  months: ExpenseHistoryMonth[];
}

/** The first month of the history that ends with `lastMonth` (`YYYY-MM`). */
export function expenseHistoryStart(lastMonth: string): string {
  return shiftIsoMonth(lastMonth, 1 - EXPENSE_HISTORY_MONTHS);
}

function historyMonth(
  month: string,
  expense: ReconciliationExpense,
  reconciliation: Reconciliation | undefined,
): ExpenseHistoryMonth {
  // By id: the expense may have had another name that month.
  const counted =
    reconciliation &&
    monthExpenses(reconciliation, [expense]).find((e) => e.id === expense.id);
  if (!counted) return { estimated: false, month };
  return {
    amount: counted.amount,
    estimated: counted.estimated,
    month,
    ...(counted.name === expense.name ? {} : { recordedName: counted.name }),
  };
}

/**
 * What `expense` cost in each of the 12 months ending with `lastMonth`
 * (`YYYY-MM`), from the months' stored `reconciliations`. This is the one
 * place that turns reconciliations into an expense's history.
 */
export function buildExpenseHistory(
  expense: ReconciliationExpense,
  reconciliations: Reconciliation[],
  lastMonth: string,
): ExpenseHistory {
  const byMonth = new Map(reconciliations.map((r) => [r.month, r]));
  const months = Array.from({ length: EXPENSE_HISTORY_MONTHS }, (_, ago) => {
    const month = shiftIsoMonth(lastMonth, -ago);
    return historyMonth(month, expense, byMonth.get(month));
  });
  const known = months.flatMap(({ amount, estimated }) =>
    amount === undefined || estimated ? [] : [amount],
  );
  return {
    ...(known.length === 0
      ? {}
      : {
          average: toCents(known.reduce((sum, a) => sum + a, 0) / known.length),
        }),
    months,
  };
}
