import type { CalendarDay } from "@/lib/calendar-day";
import {
  budgetLedgerTransactionToFirebase,
  BudgetLedgerTransactionType,
  type FirebaseBudgetLedgerTransaction,
  firebaseToBudgetLedgerTransaction,
  type NewBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { firebaseToBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  type GoalMove,
  moveGoal,
  type StoredGoalsByLedger,
} from "@/lib/goal-move";
import { GOAL_MOVE_COPY } from "@/lib/goal-move-with-funding.copy";
import { computeGoalProgress } from "@/lib/goal-progress";
import { orderKeyAtEndOfDay } from "@/lib/ledgers/transaction-order";

/** Every ledger's transactions, as stored: ledger id → transaction id → transaction. */
type StoredTransactionsByLedger = Record<
  string,
  Record<string, unknown> | undefined
>;

/** The part of a user's stored data a goal move rewrites. */
export interface StoredUserData {
  budgetLedgerSavingsGoals?: StoredGoalsByLedger;
  budgetLedgerTransactions?: StoredTransactionsByLedger;
}

export interface GoalMoveWithFunding extends GoalMove {
  /** Pre-generated keys for the transfer out and in. */
  transferOutId: string;
  transferInId: string;
  /** When the transfer is recorded (its `createdAt`). */
  now: Date;
}

export type GoalMoveWithFundingResult =
  | { ok: true; data: StoredUserData }
  | { ok: false; reason: "has-purchases" | "missing" };

/**
 * A goal's unspent funding in its old ledger at the end of the move day:
 * the ledger replayed through `movedAt`, so a deposit dated later, which the
 * ledger hasn't received yet, never travels with the goal.
 */
function fundingToMove(data: StoredUserData, move: GoalMove): number {
  const goals = parseCollection(
    data.budgetLedgerSavingsGoals?.[move.fromLedgerId] ?? {},
    (id, entry) =>
      firebaseToBudgetLedgerSavingsGoal(id, move.fromLedgerId, entry),
  );
  const goal = goals.find((g) => g.id === move.goalId);
  if (goal === undefined) return 0;
  const transactions = parseCollection(
    data.budgetLedgerTransactions?.[move.fromLedgerId] ?? {},
    (id, entry) =>
      firebaseToBudgetLedgerTransaction(id, move.fromLedgerId, entry),
  ).filter((tx) => tx.date <= move.movedAt);
  const { funded } = computeLedgerGoalFunding(goals, transactions);
  return computeGoalProgress({ ...goal, fundedAmount: funded[goal.id] ?? 0 })
    .fundedAvailable;
}

/** `record`, stored after the rest of `date` in its ledger. */
function storedAtEndOfDay(
  ledger: Record<string, unknown>,
  ledgerId: string,
  record: NewBudgetLedgerTransaction & { date: CalendarDay },
  now: Date,
): FirebaseBudgetLedgerTransaction {
  const existing = parseCollection(ledger, (id, entry) =>
    firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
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
 * goal's funding at the end of the move day, fixed from then on.
 */
export function moveGoalWithFunding(
  data: StoredUserData,
  move: GoalMoveWithFunding,
): GoalMoveWithFundingResult {
  const moved = moveGoal(data.budgetLedgerSavingsGoals ?? {}, move);
  if (!moved.ok) return moved;
  const amount = fundingToMove(data, move);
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
