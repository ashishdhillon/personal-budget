import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { cashCapOn, type LedgerCashCaps } from "@/lib/ledgers/cash-cap";
import {
  balanceCents,
  groupLedgerDays,
  type LedgerBalanceResult,
  settleLedgerDay,
} from "@/lib/reconciliation/ledger-balance";

export interface LedgerPeriodChangeInput {
  /** The ledger's cash caps; each day settles with the cap in force on it. */
  ledger: LedgerCashCaps;
  /** Whether a calendar day falls in the period, e.g. the current month. */
  inPeriod: (date: CalendarDay) => boolean;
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
 * Settles every day exactly as `calculateLedgerBalance` does
 * (`groupLedgerDays` / `settleLedgerDay`), and adds up the change each of
 * the period's days made to each balance. The figures therefore reconcile
 * with the ledger's balances: the cash and invested changes add up to the
 * period's deposits minus expenses, and each is the period's step in that
 * balance's settlement.
 */
export function calculateLedgerPeriodChange({
  ledger,
  inPeriod,
  transactions,
}: LedgerPeriodChangeInput): LedgerPeriodChange {
  let balance: LedgerBalanceResult = { cashBalance: 0, investmentBalance: 0 };
  let cashChange = 0;
  let investmentChange = 0;
  for (const day of groupLedgerDays(transactions)) {
    const next = settleLedgerDay(balance, day.net, cashCapOn(ledger, day.date));
    if (inPeriod(day.date)) {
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
