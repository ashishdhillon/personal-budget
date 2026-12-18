import type { CalendarDay } from "@/lib/calendar-day";
import {
  budgetLedgerTransactionToFirebase,
  BudgetLedgerTransactionType,
  type FirebaseBudgetLedgerTransaction,
  firebaseToBudgetLedgerTransaction,
  type NewBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  parseCollection,
  readCollection,
} from "@/lib/firebase/schema/parse-collection";
import { firebaseToBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import { type GoalMove, moveGoal } from "@/lib/goal-move";
import { GOAL_MOVE_COPY } from "@/lib/goal-move-with-funding.copy";
import { computeGoalProgress } from "@/lib/goal-progress";
import { orderKeyAtEndOfDay } from "@/lib/ledgers/transaction-order";
import type { StoredUserData } from "@/lib/user-data";

export interface GoalMoveWithFunding extends GoalMove {
  /** Pre-generated keys for the transfer out and in. */
  transferOutId: string;
  transferInId: string;
  /** When the transfer is recorded (its `createdAt`). */
  now: Date;
}

/**
 * Why a goal can't move. `unreadable-ledger`: a goal or transaction in its old
 * ledger can't be read.
 */
export type GoalMoveRefusal = "has-purchases" | "missing" | "unreadable-ledger";

export type GoalMoveWithFundingResult =
  { ok: true; data: StoredUserData } | { ok: false; reason: GoalMoveRefusal };

/**
 * A goal's unspent funding in its old ledger at the end of the move day:
 * the ledger replayed through `movedAt`, so a deposit dated later, which the
 * ledger hasn't received yet, never travels with the goal. `undefined` when a
 * goal or transaction in that ledger can't be read: the amount is stored for
 * good, so it is never worked out without one.
 */
function fundingToMove(
  data: StoredUserData,
  move: GoalMove,
): number | undefined {
  const goalsRead = readCollection(
    `budgetLedgerSavingsGoals/${move.fromLedgerId}`,
    data.budgetLedgerSavingsGoals?.[move.fromLedgerId],
    (id, entry) =>
      firebaseToBudgetLedgerSavingsGoal(id, move.fromLedgerId, entry),
  );
  const transactionsRead = readCollection(
    `budgetLedgerTransactions/${move.fromLedgerId}`,
    data.budgetLedgerTransactions?.[move.fromLedgerId],
    (id, entry) =>
      firebaseToBudgetLedgerTransaction(id, move.fromLedgerId, entry),
  );
  if (goalsRead.hasUnreadable || transactionsRead.hasUnreadable) {
    return undefined;
  }
  const goals = goalsRead.records;
  const goal = goals.find((g) => g.id === move.goalId);
  if (goal === undefined) return 0;
  const transactions = transactionsRead.records.filter(
    (tx) => tx.date <= move.movedAt,
  );
  const { funded, owed } = computeLedgerGoalFunding(goals, transactions);
  return computeGoalProgress({
    ...goal,
    fundedAmount: funded[goal.id] ?? 0,
    owedAmount: owed[goal.id] ?? 0,
  }).fundedAvailable;
}

/** `record`, stored after the rest of `date` in its ledger. */
function storedAtEndOfDay(
  ledger: Record<string, unknown>,
  ledgerId: string,
  record: NewBudgetLedgerTransaction & { date: CalendarDay },
  now: Date,
): FirebaseBudgetLedgerTransaction {
  const existing = parseCollection(
    `budgetLedgerTransactions/${ledgerId}`,
    ledger,
    (id, entry) => firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
  );
  return budgetLedgerTransactionToFirebase({
    ...record,
    createdAt: now,
    order: orderKeyAtEndOfDay(existing, record.date),
  });
}

/**
 * Moves a goal to another ledger (`moveGoal`) and carries its unspent funding
 * with it, all in one rewrite of the user's data, so a move never lands
 * without its funding or the other way round. The funding leaves the old
 * ledger as an expense against the goal's old-ledger record and arrives in
 * the new one as a deposit for the goal (`isGoalTransferIn`), both dated
 * `movedAt` and sharing a `transferId` (`isGoalTransfer`). The amount is the
 * goal's funding at the end of the move day, fixed from then on, so the move
 * is refused while that can't be worked out.
 */
export function moveGoalWithFunding(
  data: StoredUserData,
  move: GoalMoveWithFunding,
): GoalMoveWithFundingResult {
  const moved = moveGoal(data.budgetLedgerSavingsGoals ?? {}, move);
  if (!moved.ok) return moved;
  const amount = fundingToMove(data, move);
  if (amount === undefined) {
    return { ok: false, reason: "unreadable-ledger" };
  }
  if (amount <= 0) {
    return {
      ok: true,
      data: { ...data, budgetLedgerSavingsGoals: moved.goals },
    };
  }

  const transactions = data.budgetLedgerTransactions ?? {};
  const fromLedger = transactions[move.fromLedgerId] ?? {};
  const toLedger = transactions[move.toLedgerId] ?? {};
  const transfer = {
    amount,
    date: move.movedAt,
    transferId: move.tombstoneId,
  };
  return {
    ok: true,
    data: {
      ...data,
      budgetLedgerSavingsGoals: moved.goals,
      budgetLedgerTransactions: {
        ...transactions,
        [move.fromLedgerId]: {
          ...fromLedger,
          [move.transferOutId]: storedAtEndOfDay(
            fromLedger,
            move.fromLedgerId,
            {
              ...transfer,
              type: BudgetLedgerTransactionType.Expense,
              description: GOAL_MOVE_COPY.transferOut(move.name),
              goalId: move.tombstoneId,
            },
            move.now,
          ),
        },
        [move.toLedgerId]: {
          ...toLedger,
          [move.transferInId]: storedAtEndOfDay(
            toLedger,
            move.toLedgerId,
            {
              ...transfer,
              type: BudgetLedgerTransactionType.Deposit,
              description: GOAL_MOVE_COPY.transferIn(move.name),
              goalId: move.goalId,
            },
            move.now,
          ),
        },
      },
    },
  };
}
