import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { cashCapOn, type LedgerCashCaps } from "@/lib/ledgers/cash-cap";
import { compareLedgerTransactions } from "@/lib/ledgers/transaction-order";
import { applyDepositSplit } from "@/lib/reconciliation/deposit-split";
import { applyExpenseDeduction } from "@/lib/reconciliation/expense-deduction";
import { toCents } from "@/lib/reconciliation/to-cents";

export interface LedgerBalanceInput {
  /** The ledger's cash caps; each day settles with the cap in force on it. */
  ledger: LedgerCashCaps;
  startingCashBalance?: number;
  startingInvestmentBalance?: number;
  transactions: BudgetLedgerTransaction[];
}

export interface LedgerBalanceResult {
  cashBalance: number;
  investmentBalance: number;
}

/** One calendar day of a ledger's transactions. */
export interface LedgerDay {
  date: CalendarDay;
  /** The day's deposits minus its expenses, to the cent. */
  net: number;
  /** The day's transactions, in `compareLedgerTransactions` order. */
  transactions: BudgetLedgerTransaction[];
}

/**
 * Groups a ledger's transactions by calendar day, days in order. Balances
 * settle once per day on the day's net, so the order of transactions within a
 * day never changes a balance; it only orders the rows shown.
 */
export function groupLedgerDays(
  transactions: BudgetLedgerTransaction[],
): LedgerDay[] {
  const days: LedgerDay[] = [];
  for (const tx of [...transactions].sort(compareLedgerTransactions)) {
    const signed =
      tx.type === BudgetLedgerTransactionType.Deposit ? tx.amount : -tx.amount;
    const day = days.at(-1);
    if (day?.date === tx.date) {
      day.net = toCents(day.net + signed);
      day.transactions.push(tx);
    } else {
      days.push({ date: tx.date, net: toCents(signed), transactions: [tx] });
    }
  }
  return days;
}

/**
 * Rounds to whole cents and turns -0 into 0, so float dust left by spending
 * exactly what was deposited never reads as overspent (or as "-$0.00").
 */
export function balanceCents(amount: number): number {
  return toCents(amount) || 0;
}

/**
 * Settles one day's net on a ledger's cash and investment balances, each
 * rounded to whole cents, with `cashCap` the cap in force that day
 * (`cashCapOn`). A positive net is deposited (repaying overspent cash,
 * filling cash to the cap, overflowing to investment); a negative net is
 * spent (from cash, then investment, then overspending cash); zero changes
 * nothing.
 */
export function settleLedgerDay(
  balance: LedgerBalanceResult,
  net: number,
  cashCap: number | undefined,
): LedgerBalanceResult {
  if (net === 0) return balance;
  const next =
    net > 0
      ? applyDepositSplit({ ...balance, cashCap, depositAmount: net })
      : applyExpenseDeduction({ ...balance, expenseAmount: -net });
  return {
    cashBalance: balanceCents(next.cashBalance),
    investmentBalance: balanceCents(next.investmentBalance),
  };
}

/**
 * How far a ledger is overspent: the amount its cash is below zero, to the
 * cent, or 0 when it is not overspent.
 */
export function overspentAmount(cashBalance: number): number {
  return Math.max(0, -balanceCents(cashBalance));
}

/** Whether a ledger's cash is below zero, to the cent. */
export function isOverspent(cashBalance: number): boolean {
  return overspentAmount(cashBalance) > 0;
}

/**
 * Computes the cash and investment balance of a ledger by settling its
 * transactions one calendar day at a time (`groupLedgerDays`,
 * `settleLedgerDay`). Every transaction passed in counts, including any dated
 * after today.
 *
 * A day that nets positive repays any negative cash, then fills the cash
 * portion up to the cash cap in force that day (`cashCapOn`); any amount above
 * the cap overflows into the investment portion, so changing the cap re-splits
 * only the days from the change on. A day that nets negative deducts from cash
 * first, then from investment; whatever is left makes the cash balance
 * negative. So a same-day deposit funds a same-day expense whatever order
 * they were entered in. The investment balance never goes below zero.
 * Nothing is clamped, so the total always equals deposits minus expenses.
 *
 * @param startingCashBalance - Initial cash balance before settling
 *   transactions. Defaults to 0. Pass a non-zero value to continue from an
 *   arbitrary balance, e.g. when chaining multi-period calculations.
 * @param startingInvestmentBalance - Initial investment balance before
 *   settling transactions. Defaults to 0. Pass a non-zero value to continue
 *   from an arbitrary balance, e.g. when chaining multi-period calculations.
 */
export function calculateLedgerBalance({
  ledger,
  startingCashBalance = 0,
  startingInvestmentBalance = 0,
  transactions,
}: LedgerBalanceInput): LedgerBalanceResult {
  return groupLedgerDays(transactions).reduce<LedgerBalanceResult>(
    (balance, day) =>
      settleLedgerDay(balance, day.net, cashCapOn(ledger, day.date)),
    {
      cashBalance: startingCashBalance,
      investmentBalance: startingInvestmentBalance,
    },
  );
}
