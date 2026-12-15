import {
  type BudgetLedgerSavingsGoal,
  isGoalOpen,
  type SavingsGoalKind,
} from "@/lib/firebase/schema/savings-goals";
import { allocateDeposit } from "@/lib/goal-allocation";
import { computeGoalProgress } from "@/lib/goal-progress";

function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * What a goal can still take before its funding reaches its target. Funding
 * first repays any spending beyond what was funded (see `computeGoalProgress`),
 * so this is measured from `fundedAmount`, not from what the goal has covered.
 */
function fundingRoomCents(goal: BudgetLedgerSavingsGoal): number {
  return Math.max(0, toCents(goal.targetAmount) - toCents(goal.fundedAmount));
}

/**
 * Flows money that is in the ledger into its goals' funding: the one place
 * that decides how such money is shared. Closing a goal sends its unspent
 * funding here, and deposits (#763) and other sources are meant to as well.
 *
 * `amount` is split across `goals` by the ledger's funding priority (the Zipf
 * weights of `allocateDeposit`), never giving a goal more than it needs to
 * reach its target. What a full goal would have taken goes to the others by
 * the same weights; what no goal can take stays as unassigned ledger cash.
 * Closed goals never take funding. Pure: it reads nothing and writes nothing.
 *
 * @param goals - The ledger's goals; closed ones are skipped.
 * @returns The amount each goal receives, keyed by goal id. Goals that get
 *   nothing are left out.
 */
export function reflowToLedgerGoals(
  goals: BudgetLedgerSavingsGoal[],
  amount: number,
  random: () => number = Math.random,
): Record<string, number> {
  const addedCents: Record<string, number> = {};
  let remainingCents = toCents(amount);
  const openGoals = goals.filter(isGoalOpen);

  while (remainingCents > 0) {
    const recipients = openGoals.filter(
      (goal) => fundingRoomCents(goal) - (addedCents[goal.id] ?? 0) > 0,
    );
    if (recipients.length === 0) break;

    const shares = allocateDeposit(recipients, remainingCents, random);
    let anyCapped = false;
    for (const goal of recipients) {
      const room = fundingRoomCents(goal) - (addedCents[goal.id] ?? 0);
      const share = shares[goal.id] ?? 0;
      const given = Math.min(share, room);
      if (given < share) anyCapped = true;
      addedCents[goal.id] = (addedCents[goal.id] ?? 0) + given;
      remainingCents -= given;
    }
    if (!anyCapped) break;
  }

  return Object.fromEntries(
    Object.entries(addedCents)
      .filter(([, cents]) => cents > 0)
      .map(([id, cents]) => [id, cents / 100]),
  );
}

/** The ledger's open goals, in priority order and numbered from 1. */
function renumberOpenGoals(
  goals: BudgetLedgerSavingsGoal[],
): BudgetLedgerSavingsGoal[] {
  return goals
    .filter(isGoalOpen)
    .sort((a, b) => a.priority - b.priority)
    .map((goal, index) => ({ ...goal, priority: index + 1 }));
}

/**
 * Closes a goal among its ledger's goals. The goal keeps funding only for
 * what it spent; the rest of its funding goes to the ledger's other open
 * goals (see `reflowToLedgerGoals`), whose priorities close up the gap.
 *
 * @param closedAt - The calendar day of closing, as `YYYY-MM-DD`.
 * @returns Every goal of the ledger after closing, or `undefined` when the
 *   goal is missing or already closed.
 */
export function closeGoalAmong(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  closedAt: string,
  random: () => number = Math.random,
): BudgetLedgerSavingsGoal[] | undefined {
  const goal = goals.find((g) => g.id === goalId);
  if (goal === undefined || !isGoalOpen(goal)) return undefined;

  const { fundedAvailable, spentAmount } = computeGoalProgress(goal);
  const closed: BudgetLedgerSavingsGoal = {
    ...goal,
    closedAt,
    fundedAmount: Math.min(goal.fundedAmount, spentAmount),
  };
  const open = renumberOpenGoals(goals.filter((g) => g.id !== goalId));
  const shares = reflowToLedgerGoals(open, fundedAvailable, random);
  const funded = open.map((g) => ({
    ...g,
    fundedAmount: (toCents(g.fundedAmount) + toCents(shares[g.id] ?? 0)) / 100,
  }));

  return [
    ...goals.filter((g) => g.id !== goalId && !isGoalOpen(g)),
    closed,
    ...funded,
  ];
}

/**
 * Reopens a closed goal as the ledger's lowest-priority open goal, funded at
 * most for what it spent. Its purchases may have shrunk since it closed (an
 * expense edited or deleted from the ledger), so this is checked again here.
 *
 * @returns Every goal of the ledger after reopening, or `undefined` when the
 *   goal is missing or already open.
 */
export function reopenGoalAmong(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
): BudgetLedgerSavingsGoal[] | undefined {
  const goal = goals.find((g) => g.id === goalId);
  if (goal === undefined || isGoalOpen(goal)) return undefined;

  const open = renumberOpenGoals(goals);
  const reopened: BudgetLedgerSavingsGoal = {
    ...goal,
    fundedAmount: Math.min(
      goal.fundedAmount,
      computeGoalProgress(goal).spentAmount,
    ),
    priority: open.length + 1,
  };
  delete reopened.closedAt;
  return [
    ...goals.filter((g) => g.id !== goalId && !isGoalOpen(g)),
    ...open,
    reopened,
  ];
}

/**
 * Whether a goal may become `kind`. Any goal may become multi-purchase, even
 * once closed; a goal may become single-purchase only while it has no
 * purchases, since its one purchase is what closes it.
 */
export function canSwitchGoalKind(
  goal: Pick<BudgetLedgerSavingsGoal, "purchases">,
  kind: SavingsGoalKind,
): boolean {
  return kind === "multi" || goal.purchases.length === 0;
}
