import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  balanceCents,
  sortLedgerTransactions,
} from "@/lib/reconciliation/ledger-balance";

export interface TransactionWithBalance extends BudgetLedgerTransaction {
  runningBalance: number;
}

/**
 * A ledger's transactions in the order its balance replays them, each with
 * the ledger's total balance just after it. Nothing is clamped, so the last
 * row's balance is the ledger's total, overspent or not.
 */
export function computeRunningBalances(
  transactions: BudgetLedgerTransaction[],
): TransactionWithBalance[] {
  let balance = 0;
  return sortLedgerTransactions(transactions).map((tx) => {
    balance = balanceCents(
      balance +
        (tx.type === BudgetLedgerTransactionType.Deposit
          ? tx.amount
          : -tx.amount),
    );
    return { ...tx, runningBalance: balance };
  });
}
