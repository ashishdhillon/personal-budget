import type { CalendarDay } from "@/lib/calendar-day";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { compareLedgerTransactions } from "@/lib/ledgers/transaction-order";

/** A ledger's most recent transaction, as shown in the ledger list. */
export interface LedgerActivity {
  /** The transaction's calendar day, as `YYYY-MM-DD`. */
  date: CalendarDay;
  /** Signed: positive for a deposit, negative for an expense. */
  amount: number;
}

/**
 * Derive each ledger's latest activity from its transactions: the one that
 * sorts last in `compareLedgerTransactions` order, matching the top row of
 * the ledger's transaction list, which lists newest first. Ledgers with no transactions have no entry.
 */
export function latestActivityByLedger(
  transactions: BudgetLedgerTransaction[],
): Record<string, LedgerActivity> {
  const latest: Record<string, BudgetLedgerTransaction> = {};
  for (const tx of transactions) {
    const current = latest[tx.ledgerId];
    if (!current || compareLedgerTransactions(tx, current) > 0) {
      latest[tx.ledgerId] = tx;
    }
  }
  return Object.fromEntries(
    Object.entries(latest).map(([ledgerId, tx]) => [
      ledgerId,
      {
        date: tx.date,
        amount:
          tx.type === BudgetLedgerTransactionType.Deposit
            ? tx.amount
            : -tx.amount,
      },
    ]),
  );
}
