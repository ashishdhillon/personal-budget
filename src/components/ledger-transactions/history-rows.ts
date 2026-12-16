import type { CalendarDay } from "@/lib/dates";
import type { CashCapChange } from "@/lib/ledgers/cash-cap";

/** A row of a ledger's transaction history: a transaction or a cap change. */
export type LedgerHistoryRow<T> =
  | { kind: "cashCapChange"; change: CashCapChange }
  | { kind: "transaction"; transaction: T };

/**
 * A ledger's transactions in display order with its cash cap changes merged
 * in by day. A change goes ahead of the transactions on its day: it applies
 * to that whole day, every transaction on it included, so it heads the rows
 * it governs. Changes before the first transaction or after the last keep
 * their place in day order. `transactions` must be in display order
 * (`computeRunningBalances` gives them so); `changes` may come in any order.
 */
export function withCashCapChanges<T extends { date: CalendarDay }>(
  transactions: T[],
  unsortedChanges: CashCapChange[],
): LedgerHistoryRow<T>[] {
  const changes = unsortedChanges.toSorted((a, b) =>
    a.day < b.day ? -1 : a.day > b.day ? 1 : 0,
  );
  const rows: LedgerHistoryRow<T>[] = [];
  let next = 0;
  for (const transaction of transactions) {
    let change = changes[next];
    while (change !== undefined && change.day <= transaction.date) {
      rows.push({ kind: "cashCapChange", change });
      next += 1;
      change = changes[next];
    }
    rows.push({ kind: "transaction", transaction });
  }
  for (const change of changes.slice(next)) {
    rows.push({ kind: "cashCapChange", change });
  }
  return rows;
}
