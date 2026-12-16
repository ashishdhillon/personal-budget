import {
  type CalendarDay,
  calendarDayMonthIndex,
  calendarDayOf,
} from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";
import { isGoalPurchase } from "@/lib/ledgers/goal-purchase";
import {
  groupLedgerDays,
  settleLedgerDay,
} from "@/lib/reconciliation/ledger-balance";
import { toCents } from "@/lib/reconciliation/to-cents";

/**
 * Sums the cash the given transactions added to the ledger for its goals,
 * settling them one calendar day at a time as the ledger balance does
 * (`groupLedgerDays` / `settleLedgerDay`).
 *
 * The replay follows the real ledger, goal purchases included, so the cash
 * cap's headroom is the ledger's real headroom. Each day is credited with
 * what settling its net without goal purchases would add to that real cash:
 * a goal purchase doesn't reduce the day it falls on, and the room it frees
 * under the cap is there for later deposits.
 *
 * Only a day whose net without goal purchases is positive adds cash. When
 * `cashCap` is undefined, that whole net flows into cash. When a cap is set,
 * only the part that stays in cash counts, not what overflows into
 * investments. A day that repays an overspent (negative) cash balance counts
 * only what it adds above zero: repaying the overspending leaves nothing for
 * the ledger's goals.
 *
 * Also returns the first day that added cash, which starts the averaging
 * window, or undefined when no day did.
 */
function sumCashAdded(
  transactions: BudgetLedgerTransaction[],
  cashCap: number | undefined,
): { cashAdded: number; firstDay: CalendarDay | undefined } {
  let balance = { cashBalance: 0, investmentBalance: 0 };
  let cashAdded = 0;
  let firstDay: CalendarDay | undefined;

  for (const day of groupLedgerDays(transactions)) {
    const goalPurchases = day.transactions
      .filter(isGoalPurchase)
      .reduce((sum, tx) => sum + tx.amount, 0);
    const credited = settleLedgerDay(
      balance,
      toCents(day.net + goalPurchases),
      cashCap,
    );
    const added =
      Math.max(0, credited.cashBalance) - Math.max(0, balance.cashBalance);
    if (added > 0) {
      cashAdded += added;
      firstDay ??= day.date;
    }
    balance = settleLedgerDay(balance, day.net, cashCap);
  }

  return { cashAdded, firstDay };
}

/**
 * Computes the average monthly deposit amount from a transaction history.
 *
 * The time window runs from the calendar month of the first day that added
 * cash to the calendar month of the reference date (exclusive of the start
 * month — e.g. January to June yields 5 months). A deposit whose day netted
 * nothing into cash does not start the window, so it cannot dilute the rate.
 * The window is clamped to a minimum of 1 month so a single-month history
 * still yields a meaningful rate. With no day that added cash, the rate is 0.
 *
 * Only transactions on or before `referenceDate` are included — future-dated
 * entries (possible via the deposit dialog) are excluded from both the sum
 * and the window's start, so they cannot inflate the projected rate.
 *
 * Transaction dates are calendar days, so they are compared with the local
 * calendar day of `referenceDate`: a deposit dated "today" is always included,
 * whatever the caller's UTC offset.
 *
 * The sum is the cash each day added, settling the history a day at a time
 * through the ledger's balance rules: a day's expenses net against its
 * deposits. Goal purchases (`isGoalPurchase`) are left out of the rate, both
 * the sum and the window's start, so a ledger whose goals are being bought
 * as planned doesn't project a rate near zero; the ledger's balances still
 * count them. When `cashCap` is provided, only what stayed in cash counts, so a
 * persistently-high cash balance does not overstate the projected rate. Omit
 * `cashCap` (or pass `undefined`) for ledgers with no cash cap, in which case
 * a day's whole positive net counts. Either way, a day that repays overspent
 * cash counts only what it adds above zero.
 */
export function computeMonthlyDepositRate(
  transactions: BudgetLedgerTransaction[],
  referenceDate: Date = new Date(),
  cashCap?: number,
): number {
  const referenceDay = calendarDayOf(referenceDate);
  const { cashAdded, firstDay } = sumCashAdded(
    transactions.filter((tx) => tx.date <= referenceDay),
    cashCap,
  );

  if (firstDay === undefined) return 0;

  const refMonths = referenceDate.getFullYear() * 12 + referenceDate.getMonth();
  const startMonths = calendarDayMonthIndex(firstDay);

  const monthsElapsed = Math.max(1, refMonths - startMonths);

  return cashAdded / monthsElapsed;
}

/**
 * Computes the Zipf weight for each goal in the set, normalised so all shares
 * sum to 1. The harmonic sum is computed once for the entire set, making this
 * O(n) regardless of how many per-goal projections are subsequently derived.
 *
 * Returns an empty Map when the harmonic sum is 0, which occurs when `goals`
 * is empty or when all goals have non-finite priorities.
 */
export function computeZipfShares(
  goals: BudgetLedgerSavingsGoal[],
): Map<string, number> {
  const harmonic = goals.reduce((sum, g) => sum + 1 / g.priority, 0);
  if (harmonic === 0) return new Map();
  return new Map(goals.map((g) => [g.id, 1 / g.priority / harmonic]));
}

/**
 * Projects the date by which the given goal will be fully funded, given a
 * precomputed Zipf share for that goal and the ledger's monthly allocation.
 *
 * Returns `undefined` when:
 * - `monthlyAllocation` is 0 or `share` is 0 (cannot project without income)
 * - The goal has nothing left to fund (see `computeGoalProgress`)
 *
 * Prefer this function in loops where multiple goals share the same denominator
 * set — precompute shares with `computeZipfShares` and pass each goal's share
 * here to keep the total work O(n) instead of O(n²).
 */
export function computeGoalEtaFromShare(
  goal: BudgetLedgerSavingsGoal,
  share: number,
  monthlyAllocation: number,
  referenceDate: Date = new Date(),
): Date | undefined {
  const remaining = computeGoalProgress(goal).leftToFund;
  if (remaining <= 0) return undefined;

  const monthlyForGoal = monthlyAllocation * share;
  if (!(monthlyForGoal > 0)) return undefined;

  const monthsNeeded = Math.ceil(remaining / monthlyForGoal);

  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + monthsNeeded,
    1,
  );
}

/**
 * Projects the date by which the given goal will be fully funded, based on a
 * Zipf-weighted share of the ledger's monthly deposit allocation.
 *
 * Returns `undefined` when:
 * - `monthlyAllocation` is 0 (cannot project without income data)
 * - The goal has nothing left to fund (see `computeGoalProgress`)
 *
 * `allGoals` must include `goal` itself so that the Zipf denominator is
 * computed correctly across all competing goals.
 *
 * When projecting ETAs for multiple goals that share the same denominator set,
 * prefer `computeZipfShares` + `computeGoalEtaFromShare` to avoid recomputing
 * the harmonic sum for each goal.
 */
export function computeGoalEta(
  goal: BudgetLedgerSavingsGoal,
  allGoals: BudgetLedgerSavingsGoal[],
  monthlyAllocation: number,
  referenceDate: Date = new Date(),
): Date | undefined {
  if (monthlyAllocation === 0) return undefined;

  const harmonic = allGoals.reduce((sum, g) => sum + 1 / g.priority, 0);
  const share = harmonic === 0 ? 0 : 1 / goal.priority / harmonic;

  return computeGoalEtaFromShare(goal, share, monthlyAllocation, referenceDate);
}
