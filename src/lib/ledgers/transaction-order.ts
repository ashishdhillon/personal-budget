import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { type OrderKey, orderKeyBetween } from "@/lib/ledgers/order-key";

/**
 * A ledger's transactions oldest first, the order balances run in: by
 * calendar day, then by `order` key, then by id so equal keys still sort the
 * same way every time. The ledger page lists them in reverse (#870).
 * Balances depend only on the day; within a day they settle on the net.
 */
export function compareLedgerTransactions(
  a: BudgetLedgerTransaction,
  b: BudgetLedgerTransaction,
): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.order !== b.order) return a.order < b.order ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * The order key that puts a transaction after every other transaction on
 * `date`. `excludeId` leaves out the transaction being placed, so moving it
 * does not count its own old key.
 */
export function orderKeyAtEndOfDay(
  transactions: Pick<BudgetLedgerTransaction, "date" | "id" | "order">[],
  date: CalendarDay,
  excludeId?: string,
): OrderKey {
  let last: OrderKey | undefined;
  for (const tx of transactions) {
    if (tx.date !== date || tx.id === excludeId) continue;
    if (last === undefined || tx.order > last) last = tx.order;
  }
  return orderKeyBetween(last);
}
