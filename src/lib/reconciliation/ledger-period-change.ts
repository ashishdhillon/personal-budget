import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  applyLedgerTransaction,
  balanceCents,
  type LedgerBalanceResult,
  sortLedgerTransactions,
} from "@/lib/reconciliation/ledger-balance";

export interface LedgerPeriodChangeInput {
  cashCap: number | undefined;
  /** Whether a transaction falls in the period, e.g. the current month. */
  inPeriod: (tx: BudgetLedgerTransaction) => boolean;
  /** Every transaction of the ledger, not only the period's. */
  transactions: BudgetLedgerTransaction[];
}

export interface LedgerPeriodChange {
  /** How much the period's transactions changed the cash balance. */
  cashChange: number;
  /**
   * How much the period's transactions changed the invested balance: a net
   * buy when positive (cash → invested), a net sale when negative.
   */
  investmentChange: number;
}

/**
 * How a period's transactions changed a ledger's cash and invested balances.
 *
 * Replays every transaction exactly as `calculateLedgerBalance` does, and
 * adds up the change each of the period's transactions made to each
 * balance. The figures therefore reconcile with the ledger's balances: the
 * cash and invested changes add up to the period's deposits minus expenses,
 * and each is the period's step in that balance's replay.
 */
export function calculateLedgerPeriodChange({
  cashCap,
  inPeriod,
  transactions,
}: LedgerPeriodChangeInput): LedgerPeriodChange {
  let balance: LedgerBalanceResult = { cashBalance: 0, investmentBalance: 0 };
  let cashChange = 0;
  let investmentChange = 0;
  for (const tx of sortLedgerTransactions(transactions)) {
    const next = applyLedgerTransaction(balance, tx, cashCap);
    if (inPeriod(tx)) {
      cashChange += next.cashBalance - balance.cashBalance;
      investmentChange += next.investmentBalance - balance.investmentBalance;
    }
    balance = next;
  }
  return {
    cashChange: balanceCents(cashChange),
    investmentChange: balanceCents(investmentChange),
  };
}
