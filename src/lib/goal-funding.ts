import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";
import {
  applyLedgerTransaction,
  sortLedgerTransactions,
} from "@/lib/reconciliation/ledger-balance";

/**
 * Sums the cash each in-window deposit added to the ledger, by replaying the
 * transactions in the same order and through the same rules the ledger
 * balance uses (`sortLedgerTransactions` / `applyLedgerTransaction`).
 *
 * When `cashCap` is undefined, every deposit flows entirely into cash. When a
 * cap is set, only the part of each deposit that stayed in cash counts, not
 * what overflowed into investments. A deposit that repays an overspent
 * (negative) cash balance counts only what it adds above zero: repaying the
 * overspending leaves nothing for the ledger's goals.
 *
 * `inWindowIds` restricts the accumulation to deposits within the projection
 * window, while the replay processes every transaction passed in so the
 * running balance reflects all activity preceding each in-window deposit.
 */
function sumWindowedCashDeposits(
  transactions: BudgetLedgerTransaction[],
  inWindowIds: Set<string>,
  cashCap: number | undefined,
): number {
  let balance = { cashBalance: 0, investmentBalance: 0 };
  let windowedCash = 0;

  for (const tx of sortLedgerTransactions(transactions)) {
    const next = applyLedgerTransaction(balance, tx, cashCap);
    if (
      tx.type === BudgetLedgerTransactionType.Deposit &&
      inWindowIds.has(tx.id)
    ) {
      windowedCash +=
        Math.max(0, next.cashBalance) - Math.max(0, balance.cashBalance);
    }
    balance = next;
  }

  return windowedCash;
}

/**
 * Computes the average monthly deposit amount from a transaction history.
 *
 * The time window runs from the calendar month of the earliest deposit to the
 * calendar month of the reference date (exclusive of the start month — e.g.
 * January to June yields 5 months). The window is clamped to a minimum of 1
 * month so a single-month history still yields a meaningful rate.
 *
 * The earliest deposit's month is read with UTC getters (deposit dates are
 * stored as UTC midnight), matching the filter above, while the reference
 * month uses local getters since `referenceDate` carries a local time. Reading
 * the deposit with local getters would, in negative-offset timezones, place a
 * UTC-midnight first-of-month date in the previous month and inflate the
 * window by one month.
 *
 * Only deposits on or before `referenceDate` are included — future-dated
 * entries (possible via the deposit dialog) are excluded from both the sum
 * and the earliest-deposit anchor, so they cannot inflate the projected rate.
 *
 * Deposit dates are stored as UTC midnight (from ISO date strings), while
 * `referenceDate` carries a local time component. The comparison is
 * normalised to UTC midnight of the local calendar day so that a deposit
 * dated "today" is always included regardless of the caller's UTC offset.
 *
 * When `cashCap` is provided, the rate reflects only the part of each deposit
 * that stayed in cash, derived by replaying the full transaction history
 * through the ledger's balance rules, so a persistently-high cash balance does
 * not overstate the projected rate. Omit `cashCap` (or pass `undefined`) for
 * ledgers with no cash cap, in which case deposits contribute their full
 * amount. Either way, a deposit that repays overspent cash counts only what it
 * adds above zero.
 */
export function computeMonthlyDepositRate(
  transactions: BudgetLedgerTransaction[],
  referenceDate: Date = new Date(),
  cashCap?: number,
): number {
  const refDayUTC = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const isInWindow = (tx: BudgetLedgerTransaction): boolean =>
    Date.UTC(
      tx.date.getUTCFullYear(),
      tx.date.getUTCMonth(),
      tx.date.getUTCDate(),
    ) <= refDayUTC;

  const deposits = transactions.filter(
    (tx) => tx.type === BudgetLedgerTransactionType.Deposit && isInWindow(tx),
  );

  if (deposits.length === 0) return 0;

  const inWindowIds = new Set(deposits.map((tx) => tx.id));
  const totalCashDeposits = sumWindowedCashDeposits(
    transactions.filter(isInWindow),
    inWindowIds,
    cashCap,
  );

  const earliestDeposit = deposits.reduce((earliest, tx) =>
    tx.date < earliest.date ? tx : earliest,
  );

  const refMonths = referenceDate.getFullYear() * 12 + referenceDate.getMonth();
  const startMonths =
    earliestDeposit.date.getUTCFullYear() * 12 +
    earliestDeposit.date.getUTCMonth();

  const monthsElapsed = Math.max(1, refMonths - startMonths);

  return totalCashDeposits / monthsElapsed;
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
