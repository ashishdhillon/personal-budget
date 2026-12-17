import {
  type FirebaseBudgetLedgerSavingsGoal,
  FirebaseBudgetLedgerSavingsGoalSchema,
  type FirebaseSavingsGoalPurchase,
} from "@/lib/firebase/schema/savings-goals/firebase";
import type {
  BudgetLedgerSavingsGoal,
  SavingsGoalPurchase,
} from "@/lib/firebase/schema/savings-goals/types";

export function savingsGoalPurchaseToFirebase(
  purchase: Omit<SavingsGoalPurchase, "id">,
): FirebaseSavingsGoalPurchase {
  return {
    amount: purchase.amount,
    date: purchase.date,
    ...(purchase.transactionId !== undefined
      ? { transactionId: purchase.transactionId }
      : {}),
  };
}

export function budgetLedgerSavingsGoalToFirebase(
  goal: Omit<BudgetLedgerSavingsGoal, "id" | "ledgerId">,
): FirebaseBudgetLedgerSavingsGoal {
  return {
    name: goal.name,
    targetAmount: goal.targetAmount,
    priority: goal.priority,
    kind: goal.kind,
    ...(goal.createdAt !== undefined ? { createdAt: goal.createdAt } : {}),
    ...(goal.closedAt !== undefined ? { closedAt: goal.closedAt } : {}),
    ...(goal.deletedAt !== undefined ? { deletedAt: goal.deletedAt } : {}),
    ...(goal.movedGoalId !== undefined
      ? { movedGoalId: goal.movedGoalId }
      : {}),
    ...(goal.arrivalTransferId !== undefined
      ? { arrivalTransferId: goal.arrivalTransferId }
      : {}),
    ...(goal.closedPeriods.length > 0
      ? {
          closedPeriods: Object.fromEntries(
            goal.closedPeriods.map((period) => [period.closedAt, period]),
          ),
        }
      : {}),
    ...(goal.priorSettings !== undefined &&
    Object.keys(goal.priorSettings).length > 0
      ? { priorSettings: goal.priorSettings }
      : {}),
    ...(goal.purchases.length > 0
      ? {
          purchases: Object.fromEntries(
            goal.purchases.map(({ id, ...purchase }) => [
              id,
              savingsGoalPurchaseToFirebase(purchase),
            ]),
          ),
        }
      : {}),
  };
}

export function firebaseToBudgetLedgerSavingsGoal(
  id: string,
  ledgerId: string,
  data: unknown,
): BudgetLedgerSavingsGoal {
  const parsed = FirebaseBudgetLedgerSavingsGoalSchema.parse(data);
  return {
    id,
    ledgerId,
    name: parsed.name,
    targetAmount: parsed.targetAmount,
    priority: parsed.priority,
    ...(parsed.createdAt !== undefined ? { createdAt: parsed.createdAt } : {}),
    // A goal saved before kinds existed stayed open across purchases, so one
    // with purchases reads as multi-purchase.
    kind:
      parsed.kind ??
      (Object.keys(parsed.purchases ?? {}).length > 0 ? "multi" : "single"),
    ...(parsed.closedAt !== undefined ? { closedAt: parsed.closedAt } : {}),
    ...(parsed.deletedAt !== undefined ? { deletedAt: parsed.deletedAt } : {}),
    ...(parsed.movedGoalId !== undefined
      ? { movedGoalId: parsed.movedGoalId }
      : {}),
    ...(parsed.arrivalTransferId !== undefined
      ? { arrivalTransferId: parsed.arrivalTransferId }
      : {}),
    closedPeriods: Object.values(parsed.closedPeriods ?? {}).sort((a, b) =>
      a.closedAt.localeCompare(b.closedAt),
    ),
    ...(parsed.priorSettings !== undefined
      ? { priorSettings: parsed.priorSettings }
      : {}),
    purchases: Object.entries(parsed.purchases ?? {})
      .map(([purchaseId, purchase]) => ({
        id: purchaseId,
        amount: purchase.amount,
        date: purchase.date,
        ...(purchase.transactionId !== undefined
          ? { transactionId: purchase.transactionId }
          : {}),
      }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
  };
}
