import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

/**
 * Whether a transaction is an expense that bought one of the ledger's savings
 * goals: an expense that names its goal in `goalId`. Goal funding's deposit
 * rate leaves these out, so fulfilling goals does not drag the projected rate
 * toward zero; balances still count them. A deposit is never one, even with a
 * `goalId` (see `isGoalTransferIn`). A moved goal's transfer out
 * (`isGoalTransfer`) matches too: it spends the funding of the record the goal
 * left behind, the way a purchase would, so count it apart from purchases
 * wherever the two must differ.
 */
export function isGoalPurchase(tx: BudgetLedgerTransaction): boolean {
  return (
    tx.type === BudgetLedgerTransactionType.Expense && tx.goalId !== undefined
  );
}

/**
 * Whether a transaction is a deposit that brought a savings goal's funding
 * into the ledger: a deposit that names its goal in `goalId`. Moving a goal
 * to another ledger records one, and its funding goes to that goal alone.
 */
export function isGoalTransferIn(tx: BudgetLedgerTransaction): boolean {
  return (
    tx.type === BudgetLedgerTransactionType.Deposit && tx.goalId !== undefined
  );
}

/**
 * Whether a transaction is half of a moved goal's funding transfer: the
 * expense that took it out of the old ledger, or the deposit that brought it
 * in to the new one. The two share a `transferId` and are never edited or
 * deleted apart, so neither ledger gains or loses goal money on its own.
 */
export function isGoalTransfer(tx: BudgetLedgerTransaction): boolean {
  return tx.transferId !== undefined && tx.goalId !== undefined;
}
