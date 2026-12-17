import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  type BudgetLedgerSavingsGoal,
  type FundedSavingsGoal,
  isGoalDeleted,
} from "@/lib/firebase/schema/savings-goals";
import { ledgerEventDays } from "@/lib/goal-ledger-events";
import { isGoalOpenOn, reflowToLedgerGoals } from "@/lib/goal-reflow";
import { goalSettingsOn } from "@/lib/goal-settings";
import { dollarsToWholeCents } from "@/lib/reconciliation/to-cents";

/** What a day's deposits offered the ledger's goals. */
export interface GoalInflow {
  date: CalendarDay;
  amount: number;
}

export interface LedgerGoalFunding {
  /** Each goal's funding (spent or not), keyed by goal id. */
  funded: Record<string, number>;
  /**
   * The ledger's money that no goal holds: its balance less every goal's
   * unspent funding. Negative when spending has eaten into money set aside
   * for goals; later deposits refill it before funding goals.
   */
  unassigned: number;
  /**
   * Per day, the part of the day's net deposit that went on to the goals
   * after refilling negative unassigned money, whether or not the goals could
   * take it all. The deposit rate that projects goal ETAs is built from it.
   */
  inflows: GoalInflow[];
}

/**
 * Derives the funding of one ledger's goals by replaying the ledger a
 * calendar day at a time, as its balance is (`groupLedgerDays`). It settles
 * each day's net on unassigned money rather than through `settleLedgerDay`:
 * the whole deposit funds goals, so how the cash cap splits it between cash
 * and investments doesn't change funding. Nothing is stored, so editing or
 * deleting any past transaction, or closing a goal, re-derives every goal's
 * funding.
 *
 * Each day, in order:
 * 1. A goal whose target came down that day below its funding keeps only its
 *    new target (or what it spent, if more); the rest comes back to the
 *    ledger as a deposit would (step 3).
 * 2. Each goal transfer in (`isGoalTransferIn`), a moved goal's funding
 *    arriving with it, funds that goal up to its target; the rest comes in
 *    as a deposit would (step 3).
 * 3. The day's net, leaving out purchases for `goals` (`isGoalPurchase`; a
 *    purchase for any other goal is a plain expense), settles on the
 *    ledger's unassigned money. The whole deposit counts, whether the cash
 *    cap keeps it in cash or sends it to investments. A positive net first
 *    refills unassigned money that is below zero (an overspent ledger, or
 *    spending that ate into goal money); the rest flows to the goals open
 *    that day (`isGoalOpenOn`), or closing that day, through
 *    `reflowToLedgerGoals`, and what they can't take stays unassigned. A
 *    negative net comes out of unassigned money.
 * 4. Each goal purchase spends its goal's unspent funding. Whatever the
 *    funding can't cover comes out of unassigned money, and the goal's
 *    funding rises to match its purchases, so later funding is never asked to
 *    pay for that purchase a second time.
 * 5. Each goal closing that day keeps funding only for what it spent; the
 *    rest comes back to the ledger as a deposit would, refilling unassigned
 *    money below zero before the goals still open take it.
 *
 * Each day uses the priorities and targets in force that day
 * (`goalSettingsOn`): a change applies from its day on, the whole of that
 * day included, and never rewrites funding before it. Unassigned money is
 * never handed out later: a new goal, or one whose target went up, fills
 * only from later deposits and closings.
 *
 * @param goals - The ledger's goals, open and closed.
 * @param transactions - The ledger's transactions, all of them.
 */
export function computeLedgerGoalFunding(
  goals: BudgetLedgerSavingsGoal[],
  transactions: BudgetLedgerTransaction[],
): LedgerGoalFunding {
  const funded = new Map(goals.map((goal) => [goal.id, 0]));
  const spent = new Map(goals.map((goal) => [goal.id, 0]));
  const inflows: GoalInflow[] = [];
  let unassigned = 0;

  // A goal that moves away and back on one day shares that day once, through
  // whichever of its records here arrived first: the funding a later one
  // brings already holds that share (`moveGoalWithFunding` replays through
  // the move day). Move ids are push keys, so they sort in the order the
  // moves were made, and a record that claims no arrival was here first.
  const identity = (goal: BudgetLedgerSavingsGoal) =>
    goal.movedGoalId ?? goal.id;
  const isBackOn = (goal: BudgetLedgerSavingsGoal, date: CalendarDay) => {
    const arrival = goal.arrivalTransferId;
    return (
      arrival !== undefined &&
      goal.createdAt === date &&
      goals.some(
        (other) =>
          other.id !== goal.id &&
          identity(other) === identity(goal) &&
          // It took part that day: open, or closing as it left.
          (isGoalOpenOn(other, date) || other.closedAt === date) &&
          (other.arrivalTransferId === undefined ||
            other.arrivalTransferId < arrival),
      )
    );
  };

  const reflow = (
    date: CalendarDay,
    cents: number,
    closingToday: readonly string[] = [],
  ) => {
    const recipients = goals
      .filter(
        (goal) =>
          !isBackOn(goal, date) &&
          (isGoalOpenOn(goal, date) ||
            (closingToday.includes(goal.id) &&
              (goal.createdAt === undefined || goal.createdAt <= date))),
      )
      .map((goal) => {
        const settings = goalSettingsOn(goal, date);
        return {
          id: goal.id,
          priority: settings.priority,
          isClosing: closingToday.includes(goal.id),
          roomCents: Math.max(
            0,
            dollarsToWholeCents(settings.targetAmount) -
              (funded.get(goal.id) ?? 0),
          ),
        };
      });
    let given = 0;
    for (const [id, share] of Object.entries(
      reflowToLedgerGoals(recipients, cents),
    )) {
      funded.set(id, (funded.get(id) ?? 0) + share);
      given += share;
    }
    unassigned += cents - given;
  };

  // Money coming to the goals refills unassigned money below zero first, as
  // a deposit does; the rest flows to them. Returns what flowed on.
  const fundGoals = (
    date: CalendarDay,
    cents: number,
    closingToday: readonly string[] = [],
  ) => {
    const refill = Math.min(cents, Math.max(0, -unassigned));
    unassigned += refill;
    const toGoals = cents - refill;
    if (toGoals > 0) reflow(date, toGoals, closingToday);
    return toGoals;
  };

  for (const day of ledgerEventDays(goals, transactions)) {
    for (const goal of goals) {
      const keep = Math.max(
        dollarsToWholeCents(goalSettingsOn(goal, day.date).targetAmount),
        spent.get(goal.id) ?? 0,
      );
      const excess = (funded.get(goal.id) ?? 0) - keep;
      if (excess > 0) {
        funded.set(goal.id, keep);
        fundGoals(day.date, excess);
      }
    }

    for (const { goalId, cents } of day.transfersIn) {
      const goal = goals.find((g) => g.id === goalId);
      const room =
        goal === undefined
          ? 0
          : Math.max(
              0,
              dollarsToWholeCents(goalSettingsOn(goal, day.date).targetAmount) -
                (funded.get(goalId) ?? 0),
            );
      const kept = Math.min(cents, room);
      funded.set(goalId, (funded.get(goalId) ?? 0) + kept);
      if (cents > kept) fundGoals(day.date, cents - kept);
    }

    if (day.netCents > 0) {
      // A goal closing today still takes today's deposits: they come before
      // its purchase, and its closing gives back what it doesn't spend.
      const toGoals = fundGoals(day.date, day.netCents, day.closingGoalIds);
      if (toGoals > 0) inflows.push({ date: day.date, amount: toGoals / 100 });
    } else {
      unassigned += day.netCents;
    }

    for (const { goalId, cents } of day.purchases) {
      const goalSpent = (spent.get(goalId) ?? 0) + cents;
      const goalFunded = funded.get(goalId) ?? 0;
      spent.set(goalId, goalSpent);
      if (goalSpent > goalFunded) {
        unassigned -= goalSpent - goalFunded;
        funded.set(goalId, goalSpent);
      }
    }

    for (const goalId of day.closingGoalIds) {
      const goalSpent = spent.get(goalId) ?? 0;
      const release = (funded.get(goalId) ?? 0) - goalSpent;
      funded.set(goalId, goalSpent);
      if (release > 0) fundGoals(day.date, release);
    }
  }

  return {
    funded: Object.fromEntries(
      [...funded].map(([id, cents]) => [id, cents / 100]),
    ),
    unassigned: unassigned / 100,
    inflows,
  };
}

/**
 * Gives each goal its funding, derived from its own ledger's transactions
 * (`computeLedgerGoalFunding`). Goals and transactions may span ledgers.
 * Deleted goals take part in the replay but are left out of the result.
 */
export function withGoalFunding(
  goals: BudgetLedgerSavingsGoal[],
  transactions: BudgetLedgerTransaction[],
): FundedSavingsGoal[] {
  const funded: Record<string, number> = {};
  for (const ledgerId of new Set(goals.map((goal) => goal.ledgerId))) {
    Object.assign(
      funded,
      computeLedgerGoalFunding(
        goals.filter((goal) => goal.ledgerId === ledgerId),
        transactions.filter((tx) => tx.ledgerId === ledgerId),
      ).funded,
    );
  }
  return shownWithFunding(goals, funded);
}

/**
 * The goals the app shows, each with its replayed funding: deleted goals take
 * part in the replay but are left out here.
 */
export function shownWithFunding(
  goals: BudgetLedgerSavingsGoal[],
  funded: Record<string, number>,
): FundedSavingsGoal[] {
  return goals
    .filter((goal) => !isGoalDeleted(goal))
    .map((goal) => ({ ...goal, fundedAmount: funded[goal.id] ?? 0 }));
}
