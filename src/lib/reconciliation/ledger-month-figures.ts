import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import { calculateMonthlyInvestmentTarget } from "@/lib/reconciliation/monthly-investment-target";

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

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
  const match = MONTH_PATTERN.exec(month);
  if (!match) return undefined;
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const next =
    monthNumber === 12
      ? { month: 1, year: year + 1 }
      : { month: monthNumber + 1, year };
  return {
    start: `${month}-01`,
    end: `${String(next.year).padStart(4, "0")}-${String(next.month).padStart(2, "0")}-01`,
  };
}

export interface LedgerMonthFiguresLedger {
  cashCap?: number | undefined;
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
    cashCap: ledger.cashCap,
    transactions: before,
  });
  // One replay through the month's end, each transaction on its picked day.
  // This differs from the ledger page's balance only when transactions are
  // dated after the month.
  const end = calculateLedgerBalance({
    cashCap: ledger.cashCap,
    transactions: [...before, ...during],
  });
  const { netInvestmentTarget } = calculateMonthlyInvestmentTarget({
    cashCap: ledger.cashCap,
    startingCashBalance: start.cashBalance,
    startingInvestmentBalance: start.investmentBalance,
    transactions: during,
  });
  return {
    cashBalance: end.cashBalance,
    cashCap: ledger.cashCap,
    investmentBalance: end.investmentBalance,
    ledgerId: ledger.id,
    ledgerName: ledger.name,
    monthlyInvestmentTarget: netInvestmentTarget,
  };
}
