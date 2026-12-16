import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import { calculateMonthlyInvestmentTarget } from "@/lib/reconciliation/monthly-investment-target";

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The calendar day a transaction was dated, as that day's UTC midnight.
 *
 * Transaction dates are calendar-day picks, but deposits are stored at UTC
 * midnight and expenses at the browser's local midnight (#659). Local
 * midnight lies less than 12 hours from the picked day's UTC midnight for
 * timezones from UTC-11 to UTC+12, so rounding to the nearest UTC midnight
 * recovers the picked day for both conventions. Expenses entered at UTC+13 or
 * UTC+14 round to the previous day until #659 stores the picked day itself.
 */
export function transactionCalendarDay(date: Date): Date {
  return new Date(Math.round(date.getTime() / DAY_MS) * DAY_MS);
}

export interface MonthBounds {
  /** First instant of the month (UTC). */
  start: Date;
  /** First instant of the following month (UTC); exclusive. */
  end: Date;
}

/**
 * Parses a `YYYY-MM` month into its UTC bounds, or returns `undefined` when
 * the string is not a valid month. Compare a transaction against these bounds
 * by its `transactionCalendarDay`, not its raw instant.
 */
export function monthBounds(month: string): MonthBounds | undefined {
  const match = MONTH_PATTERN.exec(month);
  if (!match) return undefined;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const utcDate = (y: number, m: number) => {
    const date = new Date(0);
    date.setUTCFullYear(y, m, 1);
    return date;
  };
  return {
    start: utcDate(year, monthIndex),
    end: utcDate(year, monthIndex + 1),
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
 * day (`transactionCalendarDay`). Transactions before the month give the
 * starting balances; the month's own transactions are replayed from there.
 */
export function calculateLedgerMonthFigures({
  bounds,
  ledger,
  transactions,
}: LedgerMonthFiguresInput): LedgerMonthFigures {
  const dated = transactions.map((tx) => ({
    ...tx,
    date: transactionCalendarDay(tx.date),
  }));
  const before = dated.filter((tx) => tx.date < bounds.start);
  const during = dated.filter(
    (tx) => tx.date >= bounds.start && tx.date < bounds.end,
  );
  const start = calculateLedgerBalance({
    cashCap: ledger.cashCap,
    transactions: before,
  });
  // One replay through the month's end, each transaction on its picked day.
  // This can differ from a replay of every raw instant (as the ledger page
  // does) when later-dated transactions exist or when same-day ordering
  // shifts, until #659 normalises stored dates.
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
