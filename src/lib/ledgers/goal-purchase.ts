import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

/**
 * Whether a transaction is an expense that bought one of the ledger's savings
 * goals: an expense that names its goal in `goalId`. Goal funding's deposit
 * rate leaves these out, so fulfilling goals does not drag the projected rate
 * toward zero; balances still count them. A deposit is never one, even with a
 * `goalId`.
 */
export function isGoalPurchase(tx: BudgetLedgerTransaction): boolean {
  return (
    tx.type === BudgetLedgerTransactionType.Expense && tx.goalId !== undefined
  );
}
