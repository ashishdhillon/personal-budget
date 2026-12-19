import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { ledgerEventDays } from "@/lib/goal-ledger-events";
import {
  goalCapCents,
  ledgerReflowRecipients,
  owedCents,
} from "@/lib/goal-ledger-recipients";
import { reflowToLedgerGoals } from "@/lib/goal-reflow";

/** What a day's deposits offered the ledger's goals. */
export interface GoalInflow {
  date: CalendarDay;
  amount: number;
}

export interface LedgerGoalFunding {
  /** Each goal's funding (spent or not), keyed by goal id. */
  funded: Record<string, number>;
  /**
   * What each goal still owes for ledger purchases its funding didn't cover,
   * keyed by goal id; a goal that owes nothing is left out.
   */
  owed: Record<string, number>;
  /**
   * The ledger's money that no goal holds: its balance less every goal's
   * unspent funding, where a goal owed for its purchases counts what it owes
   * as negative unspent funding. Negative when plain expenses have eaten into
   * money set aside for goals; later deposits refill it before funding goals.
   * A goal purchase never takes it below zero: what it can't cover is owed.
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
 * 1. A goal whose cap came down that day below its funding keeps only its
 *    new cap; the rest comes back to the ledger as a deposit would (step 3).
 *    A goal's cap is its target, or what it has spent if that is more: a
 *    goal bought ahead of its funding is owed the difference, and the stored
 *    target never changes, so deleting a purchase brings the cap back down.
 * 2. Each goal transfer in (`isGoalTransferIn`), a moved goal's funding
 *    arriving with it, funds that goal up to its cap; the rest comes in as a
 *    deposit would (step 3).
 * 3. The day's net, leaving out purchases for `goals` (`isGoalPurchase`; a
 *    purchase for any other goal is a plain expense), settles on the
 *    ledger's unassigned money. The whole deposit counts, whether the cash
 *    cap keeps it in cash or sends it to investments. A positive net first
 *    refills unassigned money that is below zero (an overspent ledger, or
 *    spending that ate into goal money); the rest flows to the goals open
 *    that day (`isGoalOpenOn`) or closing that day, each up to its cap, and
 *    to the closed goals still owed for their purchases (`closedSince`),
 *    ranked where they stood when they closed, through
 *    `reflowToLedgerGoals`. A goal deleted that day while it still owes
 *    takes none (step 6 settles it). Deposits come before the day's
 *    purchases (step 4), so a goal's cap and what it owes here leave those
 *    out. What they can't take stays unassigned. A negative net comes out
 *    of unassigned money.
 * 4. Each goal purchase spends its goal's unspent funding. Unassigned money
 *    above zero, which no goal holds, covers what the funding can't, and the
 *    goal's funding rises by that much. The rest is owed: the goal's funding
 *    stays below what it spent, and later deposits repay it at the goal's
 *    own priority (step 3), never ahead of the goals above it.
 * 5. Each goal closing that day keeps funding only for what it spent; the
 *    rest comes back to the ledger as a deposit would, refilling unassigned
 *    money below zero before the goals still open take it. A goal still owed
 *    keeps its debt, and is repaid while closed.
 * 6. Each goal deleted that day settles what it still owes from unassigned
 *    money, so a hidden goal never takes deposits.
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

  const balances = { funded, spent };
  const owed = (goalId: string) => owedCents(goalId, balances);
  const capOn = (goal: BudgetLedgerSavingsGoal, date: CalendarDay) =>
    goalCapCents(goal, date, spent.get(goal.id) ?? 0);

  // A goal deleted while it still owes takes no more deposits: what it owes
  // comes out of unassigned money, as a deposit later refills.
  const settleDeleted = (goalId: string) => {
    const debt = owed(goalId);
    if (debt === 0) return;
    unassigned -= debt;
    funded.set(goalId, spent.get(goalId) ?? 0);
  };

  const reflow = (
    date: CalendarDay,
    cents: number,
    closingToday: readonly string[] = [],
  ) => {
    const recipients = ledgerReflowRecipients(
      goals,
      date,
      closingToday,
      balances,
    );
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
      const keep = capOn(goal, day.date);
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
          : Math.max(0, capOn(goal, day.date) - (funded.get(goalId) ?? 0));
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
      spent.set(goalId, (spent.get(goalId) ?? 0) + cents);
      // Money no goal holds covers what the funding can't; the rest is owed,
      // and later deposits repay it at the goal's own priority.
      const covered = Math.min(owed(goalId), Math.max(0, unassigned));
      if (covered > 0) {
        unassigned -= covered;
        funded.set(goalId, (funded.get(goalId) ?? 0) + covered);
      }
      // A purchase dated after its goal was deleted owes nothing either.
      const deletedAt = goals.find((goal) => goal.id === goalId)?.deletedAt;
      if (deletedAt !== undefined && day.date > deletedAt)
        settleDeleted(goalId);
    }

    for (const goalId of day.closingGoalIds) {
      // A goal still owed for its purchases keeps its funding, and its debt.
      const release = (funded.get(goalId) ?? 0) - (spent.get(goalId) ?? 0);
      if (release > 0) {
        funded.set(goalId, spent.get(goalId) ?? 0);
        fundGoals(day.date, release);
      }
    }

    for (const goalId of day.deletedGoalIds) settleDeleted(goalId);
  }

  return {
    funded: Object.fromEntries(
      [...funded].map(([id, cents]) => [id, cents / 100]),
    ),
    owed: Object.fromEntries(
      goals
        .map((goal) => [goal.id, owed(goal.id) / 100] as const)
        .filter(([, amount]) => amount > 0),
    ),
    unassigned: unassigned / 100,
    inflows,
  };
}
