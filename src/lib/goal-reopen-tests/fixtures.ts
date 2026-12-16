import { firebaseToBudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { firebaseToBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { closeGoalAmong } from "@/lib/goal-closing";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import { rewriteLedgerGoals } from "@/lib/goal-ledger-rewrite";
import type { StoredGoalsByLedger } from "@/lib/goal-move";
import type { StoredUserData } from "@/lib/goal-move-with-funding";
import {
  type CancelledPurchase,
  reopenGoalCancellingPurchase,
} from "@/lib/goal-reopen";

/** A stored deposit into the "fun" ledger. */
export function makeDeposit(date: string, amount: number) {
  return {
    amount,
    createdAt: `${date}T10:00:00.000Z`,
    date,
    description: "Pay",
    order: "V",
    type: "deposit",
  } as const;
}

/** A stored open goal of the "fun" ledger, created on New Year's Day. */
export function makeOpenGoal(
  name: string,
  kind: "multi" | "single",
  targetAmount: number,
  priority: number,
) {
  return { name, targetAmount, priority, kind, createdAt: "2026-01-01" };
}

/** Records the concert's purchase on `today`, as `purchaseGoal` does. */
export function recordConcert(
  data: StoredUserData,
  purchase: CancelledPurchase,
  ids: { purchaseId: string; transactionId: string },
  today: string,
): StoredUserData {
  const goals = rewriteLedgerGoals(
    data.budgetLedgerSavingsGoals?.["fun"] ?? {},
    "fun",
    (current) =>
      closeGoalAmong(
        current.map((g) =>
          g.id === "concert"
            ? {
                ...g,
                purchases: [
                  ...g.purchases,
                  {
                    id: ids.purchaseId,
                    amount: purchase.amount,
                    date: purchase.date,
                    transactionId: ids.transactionId,
                  },
                ],
              }
            : g,
        ),
        "concert",
        purchase.date,
      ),
    today,
  );
  if (goals === undefined) throw new Error("The purchase was refused");
  return {
    budgetLedgerSavingsGoals: {
      fun: goals as StoredGoalsByLedger[string],
    },
    budgetLedgerTransactions: {
      fun: {
        ...data.budgetLedgerTransactions?.["fun"],
        [ids.transactionId]: {
          type: "expense",
          date: purchase.date,
          amount: purchase.amount,
          description: purchase.description,
          notes: purchase.notes,
          createdAt: `${today}T10:00:00.000Z`,
          order: "V",
          goalId: "concert",
        },
      },
    },
  };
}

/** The "fun" ledger's derived goal funding. */
export function fundingOf(data: StoredUserData) {
  return computeLedgerGoalFunding(
    Object.entries(data.budgetLedgerSavingsGoals?.["fun"] ?? {}).map(
      ([id, entry]) => firebaseToBudgetLedgerSavingsGoal(id, "fun", entry),
    ),
    Object.entries(data.budgetLedgerTransactions?.["fun"] ?? {}).map(
      ([id, entry]) => firebaseToBudgetLedgerTransaction(id, "fun", entry),
    ),
  );
}

/** Reopens the concert on `reopenedAt`, cancelling its purchase. */
export function reopenConcert(data: StoredUserData, reopenedAt: string) {
  const result = reopenGoalCancellingPurchase(data, {
    ledgerId: "fun",
    goalId: "concert",
    reopenedAt,
  });
  if (!result.ok || result.cancelled === undefined) {
    throw new Error("The reopen was refused");
  }
  return { data: result.data, cancelled: result.cancelled };
}
