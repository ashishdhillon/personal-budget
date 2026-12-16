import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";

export interface MonthlyInvestmentTargetInput {
  cashCap: number | undefined;
  startingCashBalance: number;
  startingInvestmentBalance: number;
  transactions: BudgetLedgerTransaction[];
}

export interface MonthlyInvestmentTargetResult {
  netInvestmentTarget: number;
}

/**
 * Computes the net investment buy/sell target for a single ledger over a
 * given period by replaying its transactions from the provided starting balances.
 *
 * A positive result means the investment portion grew (buy signal); a negative
 * result means the investment portion shrank (sell signal). The caller is
 * responsible for passing only the transactions that fall within the period of
 * interest (e.g. a single calendar month).
 *
 * Deposit overflow: deposits repay any overspent cash, then fill cash up to the
 * cap; any remainder goes to investment. Expense shortfall: expenses draw from
 * cash first, then from investment; anything left overspends cash, never
 * investment. So the target counts only money that really moved in or out of
 * the investment portion.
 */
export function calculateMonthlyInvestmentTarget({
  cashCap,
  startingCashBalance,
  startingInvestmentBalance,
  transactions,
}: MonthlyInvestmentTargetInput): MonthlyInvestmentTargetResult {
  const { investmentBalance } = calculateLedgerBalance({
    cashCap,
    startingCashBalance,
    startingInvestmentBalance,
    transactions,
  });
  return { netInvestmentTarget: investmentBalance - startingInvestmentBalance };
}
