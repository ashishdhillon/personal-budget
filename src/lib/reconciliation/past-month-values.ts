import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";

/** Last month's values that /reconcile hints beside this month's inputs. */
export interface PastMonthValues {
  /** Each bill's amount, by expense id: only amounts that were entered. */
  expenseAmounts: Record<string, number>;
  /** Each card's statement balance, by card id. */
  statementBalances: Record<string, number>;
}

/**
 * The values a month had, for the next month to show as hints. A closed month
 * reads from its snapshot, which keeps what the month counted; an open one, or
 * one whose snapshot can't be read, from its stored inputs. A bill the month
 * only estimated is left out: it was never a real amount. `monthExpenses` reads
 * every bill a month counted, estimates included.
 */
export function pastMonthValues(
  reconciliation: Reconciliation | null | undefined,
): PastMonthValues {
  if (!reconciliation) return { expenseAmounts: {}, statementBalances: {} };
  const { closed } = reconciliation;
  if (closed) {
    return {
      expenseAmounts: Object.fromEntries(
        closed.expenses
          .filter((e) => !e.estimated)
          .map((e) => [e.id, e.amount]),
      ),
      statementBalances: Object.fromEntries(
        closed.cards.flatMap((c) =>
          c.statementBalance === undefined ? [] : [[c.id, c.statementBalance]],
        ),
      ),
    };
  }
  return {
    expenseAmounts: reconciliation.expenseAmounts,
    statementBalances: Object.fromEntries(
      Object.entries(reconciliation.cardBalances).flatMap(([id, b]) =>
        b.statementBalance === undefined ? [] : [[id, b.statementBalance]],
      ),
    ),
  };
}
