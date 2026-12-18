import type { CalendarDay } from "@/lib/calendar-day";
import { readOrReport } from "@/lib/firebase/read-or-report";
import {
  type BudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
  isGoalDeleted,
} from "@/lib/firebase/schema/savings-goals";
import { rewriteLedgerGoals } from "@/lib/goal-ledger-rewrite";
import type { StoredGoalsByLedger } from "@/lib/goal-move";
import { reopenGoalCancellingPurchase } from "@/lib/goal-reopen";
import type { StoredUserData } from "@/lib/user-data";

/**
 * What becomes of a closed goal when the expense of one of its purchases is
 * deleted: it is reopened, kept closed with its other purchases, or deleted.
 */
export type ClosedGoalPurchaseDelete = "delete-goal" | "keep-closed" | "reopen";

export interface TransactionDelete {
  ledgerId: string;
  transactionId: string;
  /** The calendar day of the delete, as `YYYY-MM-DD`. */
  deletedOn: CalendarDay;
  /**
   * For the purchase of a closed goal. Unset, a single-purchase goal, which
   * closed on that purchase, is reopened, and a multi-purchase one stays
   * closed.
   */
  closedGoal?: ClosedGoalPurchaseDelete;
}

/**
 * The closed goal, not deleted, that has a purchase recorded by
 * `transactionId`, if the app can read it.
 */
function closedGoalWith(
  goals: StoredGoalsByLedger[string],
  ledgerId: string,
  transactionId: string,
): BudgetLedgerSavingsGoal | undefined {
  for (const [goalId, entry] of Object.entries(goals ?? {})) {
    // A goal the app can't read is left as stored.
    const goal = readOrReport(goalId, () =>
      firebaseToBudgetLedgerSavingsGoal(goalId, ledgerId, entry),
    );
    if (
      goal?.closedAt !== undefined &&
      !isGoalDeleted(goal) &&
      goal.purchases.some((p) => p.transactionId === transactionId)
    )
      return goal;
  }
  return undefined;
}

/**
 * `data` with the closed goal `goal` done with as `choice` says, before its
 * purchase is removed: reopened as reopening it would
 * (`reopenGoalCancellingPurchase`), deleted from `deletedOn` as deleting it
 * would, already closed, or left as it is.
 */
function withClosedGoal(
  data: StoredUserData,
  ledgerId: string,
  goal: BudgetLedgerSavingsGoal,
  choice: ClosedGoalPurchaseDelete,
  deletedOn: CalendarDay,
): StoredUserData {
  if (choice === "keep-closed") return data;
  if (choice === "reopen") {
    const reopened = reopenGoalCancellingPurchase(data, {
      ledgerId,
      goalId: goal.id,
      reopenedAt: deletedOn,
    });
    return reopened.ok ? reopened.data : data;
  }
  const goals = rewriteLedgerGoals(
    data.budgetLedgerSavingsGoals?.[ledgerId] ?? {},
    ledgerId,
    (current) =>
      current.map((g) =>
        g.id === goal.id ? { ...g, deletedAt: deletedOn } : g,
      ),
    deletedOn,
  );
  return goals === undefined
    ? data
    : {
        ...data,
        budgetLedgerSavingsGoals: {
          ...data.budgetLedgerSavingsGoals,
          [ledgerId]: goals as StoredGoalsByLedger[string],
        },
      };
}

/** The ledger's goals, as stored, without any purchase `transactionId` records. */
function withoutPurchasesOf(
  goals: StoredGoalsByLedger[string],
  transactionId: string,
): StoredGoalsByLedger[string] {
  return Object.fromEntries(
    Object.entries(goals ?? {}).map(([goalId, goal]) => {
      const purchases = Object.entries(goal.purchases ?? {});
      const kept = purchases.filter(
        ([, purchase]) => purchase.transactionId !== transactionId,
      );
      return [
        goalId,
        kept.length === purchases.length
          ? goal
          : { ...goal, purchases: Object.fromEntries(kept) },
      ];
    }),
  );
}

/**
 * Deletes a ledger transaction with any goal purchase it records. When it is
 * the purchase of a closed goal, that goal is first reopened, deleted or kept
 * closed, as `closedGoal` says. A single-purchase goal reopened this way is
 * reopened as reopening it would (`reopenGoalCancellingPurchase`): its
 * closing goes with the purchase, so deleting the expense and reopening the
 * goal leave the same history. Goals the app can't read are left as stored.
 */
export function deleteTransactionCancellingPurchase(
  data: StoredUserData,
  del: TransactionDelete,
): StoredUserData {
  const { ledgerId, transactionId, deletedOn } = del;
  const goal = closedGoalWith(
    data.budgetLedgerSavingsGoals?.[ledgerId],
    ledgerId,
    transactionId,
  );
  const base =
    goal === undefined
      ? data
      : withClosedGoal(
          data,
          ledgerId,
          goal,
          del.closedGoal ?? (goal.kind === "single" ? "reopen" : "keep-closed"),
          deletedOn,
        );

  return {
    ...base,
    budgetLedgerSavingsGoals: {
      ...base.budgetLedgerSavingsGoals,
      [ledgerId]: withoutPurchasesOf(
        base.budgetLedgerSavingsGoals?.[ledgerId],
        transactionId,
      ),
    },
    budgetLedgerTransactions: {
      ...base.budgetLedgerTransactions,
      [ledgerId]: Object.fromEntries(
        Object.entries(base.budgetLedgerTransactions?.[ledgerId] ?? {}).filter(
          ([id]) => id !== transactionId,
        ),
      ),
    },
  };
}
