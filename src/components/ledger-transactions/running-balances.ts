import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { compareLedgerTransactions } from "@/lib/ledgers/transaction-order";
import { balanceCents } from "@/lib/reconciliation/ledger-balance";

export interface TransactionWithBalance extends BudgetLedgerTransaction {
  runningBalance: number;
}

/**
 * A ledger's transactions oldest first (`compareLedgerTransactions`), each
 * with the ledger's total balance (cash plus invested) just after it. The
 * total is deposits minus expenses so far, so per-day settlement, which only
 * decides the cash/invested split, never changes it; a row can show a passing
 * negative within a day. Nothing is clamped, so the newest transaction's
 * balance is the ledger's total, overspent or not.
 */
export function computeRunningBalances(
  transactions: BudgetLedgerTransaction[],
): TransactionWithBalance[] {
  let balance = 0;
  return [...transactions].sort(compareLedgerTransactions).map((tx) => {
    balance = balanceCents(
      balance +
        (tx.type === BudgetLedgerTransactionType.Deposit
          ? tx.amount
          : -tx.amount),
    );
    return { ...tx, runningBalance: balance };
  });
}
