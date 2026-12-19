import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  type BudgetLedgerSavingsGoal,
  type FundedSavingsGoal,
  isGoalDeleted,
} from "@/lib/firebase/schema/savings-goals";
import {
  computeLedgerGoalFunding,
  type LedgerGoalFunding,
} from "@/lib/goal-ledger-funding";

/**
 * Gives each goal its funding, derived from its own ledger's transactions
 * (`computeLedgerGoalFunding`). Goals and transactions may span ledgers.
 * Deleted goals take part in the replay but are left out of the result.
 */
export function withGoalFunding(
  goals: BudgetLedgerSavingsGoal[],
  transactions: BudgetLedgerTransaction[],
): FundedSavingsGoal[] {
  const funding: GoalFundingFigures = { funded: {}, owed: {} };
  for (const ledgerId of new Set(goals.map((goal) => goal.ledgerId))) {
    const ledger = computeLedgerGoalFunding(
      goals.filter((goal) => goal.ledgerId === ledgerId),
      transactions.filter((tx) => tx.ledgerId === ledgerId),
    );
    Object.assign(funding.funded, ledger.funded);
    Object.assign(funding.owed, ledger.owed);
  }
  return shownWithFunding(goals, funding);
}

/** The per-goal figures of a replay that the app shows on each goal. */
export type GoalFundingFigures = Pick<LedgerGoalFunding, "funded" | "owed">;

/**
 * The goals the app shows, each with its replayed funding and what it owes:
 * deleted goals take part in the replay but are left out here.
 */
export function shownWithFunding(
  goals: BudgetLedgerSavingsGoal[],
  { funded, owed }: GoalFundingFigures,
): FundedSavingsGoal[] {
  return goals
    .filter((goal) => !isGoalDeleted(goal))
    .map((goal) => ({
      ...goal,
      fundedAmount: funded[goal.id] ?? 0,
      owedAmount: owed[goal.id] ?? 0,
    }));
}
