import type { CalendarDay } from "@/lib/calendar-day";
import { isIsoMonth, shiftIsoMonth } from "@/lib/dates";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { cashCapBefore, type LedgerCashCaps } from "@/lib/ledgers/cash-cap";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import { calculateMonthlyInvestmentTarget } from "@/lib/reconciliation/monthly-investment-target";

export interface MonthBounds {
  /** The month's first calendar day, as `YYYY-MM-DD`. */
  start: CalendarDay;
  /** The following month's first calendar day; exclusive. */
  end: CalendarDay;
}

/**
 * Parses a `YYYY-MM` month into its first calendar day and the next month's,
 * or returns `undefined` when the string is not a valid month. Transactions
 * are dated by calendar day, so they compare against these as strings.
 */
export function monthBounds(month: string): MonthBounds | undefined {
  if (!isIsoMonth(month)) return undefined;
  return { start: `${month}-01`, end: `${shiftIsoMonth(month, 1)}-01` };
}

export interface LedgerMonthFiguresLedger extends LedgerCashCaps {
  id: string;
  name: string;
}

export interface LedgerMonthFiguresInput {
  bounds: MonthBounds;
  ledger: LedgerMonthFiguresLedger;
  /** The ledger's transactions; any dated after the month are ignored. */
  transactions: BudgetLedgerTransaction[];
}

export interface LedgerMonthFigures {
  /** Cash portion at the end of the month. */
  cashBalance: number;
  /** The cash cap in force at the end of the month. */
  cashCap: number | undefined;
  /** Investment portion at the end of the month. */
  investmentBalance: number;
  ledgerId: string;
  ledgerName: string;
  /** The month's net change in the investment portion; positive = buy. */
  monthlyInvestmentTarget: number;
}

/**
 * A ledger's cash and investment portions at the end of a month, and that
 * month's investment target. Each transaction counts on its picked calendar
 * day. Transactions before the month give the starting balances; the month's
 * own transactions are replayed from there.
 */
export function calculateLedgerMonthFigures({
  bounds,
  ledger,
  transactions,
}: LedgerMonthFiguresInput): LedgerMonthFigures {
  const before = transactions.filter((tx) => tx.date < bounds.start);
  const during = transactions.filter(
    (tx) => tx.date >= bounds.start && tx.date < bounds.end,
  );
  const start = calculateLedgerBalance({
    ledger,
    transactions: before,
  });
  // One replay through the month's end, each transaction on its picked day.
  // This differs from the ledger page's balance only when transactions are
  // dated after the month.
  const end = calculateLedgerBalance({
    ledger,
    transactions: [...before, ...during],
  });
  const { netInvestmentTarget } = calculateMonthlyInvestmentTarget({
    ledger,
    startingCashBalance: start.cashBalance,
    startingInvestmentBalance: start.investmentBalance,
    transactions: during,
  });
  return {
    cashBalance: end.cashBalance,
    cashCap: cashCapBefore(ledger, bounds.end),
    investmentBalance: end.investmentBalance,
    ledgerId: ledger.id,
    ledgerName: ledger.name,
    monthlyInvestmentTarget: netInvestmentTarget,
  };
}
