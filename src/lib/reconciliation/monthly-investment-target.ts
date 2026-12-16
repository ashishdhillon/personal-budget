import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { LedgerCashCaps } from "@/lib/ledgers/cash-cap";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";

export interface MonthlyInvestmentTargetInput {
  /** The ledger's cash caps; each day settles with the cap in force on it. */
  ledger: LedgerCashCaps;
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
 * Balances settle once per day (see `calculateLedgerBalance`): a day that
 * nets positive repays any overspent cash, then fills cash up to the cap, and
 * the rest goes to investment; a day that nets negative draws from cash first,
 * then from investment, and anything left overspends cash, never investment.
 * So the target counts only money that really moved in or out of the
 * investment portion.
 */
export function calculateMonthlyInvestmentTarget({
  ledger,
  startingCashBalance,
  startingInvestmentBalance,
  transactions,
}: MonthlyInvestmentTargetInput): MonthlyInvestmentTargetResult {
  const { investmentBalance } = calculateLedgerBalance({
    ledger,
    startingCashBalance,
    startingInvestmentBalance,
    transactions,
  });
  return { netInvestmentTarget: investmentBalance - startingInvestmentBalance };
}
