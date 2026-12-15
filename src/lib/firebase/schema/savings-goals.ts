import { z } from "zod";

const FirebaseSavingsGoalPurchaseSchema = z.object({
  amount: z.number(),
  date: z.string(),
  transactionId: z.string().optional(),
});

const FirebaseBudgetLedgerSavingsGoalSchema = z.object({
  name: z.string(),
  targetAmount: z.number(),
  fundedAmount: z.number().default(0),
  priority: z.number(),
  purchases: z.record(z.string(), FirebaseSavingsGoalPurchaseSchema).optional(),
});

export type FirebaseSavingsGoalPurchase = z.infer<
  typeof FirebaseSavingsGoalPurchaseSchema
>;

export type FirebaseBudgetLedgerSavingsGoal = z.infer<
  typeof FirebaseBudgetLedgerSavingsGoalSchema
>;

/** Money spent on a goal: one piece of paying for it. */
export interface SavingsGoalPurchase {
  id: string;
  amount: number;
  /** The calendar day of the purchase, as `YYYY-MM-DD`. */
  date: string;
  /** The ledger expense that recorded the purchase, when there is one. */
  transactionId?: string;
}

export interface BudgetLedgerSavingsGoal {
  id: string;
  ledgerId: string;
  name: string;
  targetAmount: number;
  /**
   * Everything set aside for the goal so far, including what has since been
   * spent on it. Spending beyond it is repaid by later funding before that
   * funding counts towards the target. See `computeGoalProgress` for the
   * derived figures.
   */
  fundedAmount: number;
  priority: number;
  /** Purchases made towards the goal, oldest first. */
  purchases: SavingsGoalPurchase[];
}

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
    fundedAmount: goal.fundedAmount,
    priority: goal.priority,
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
    fundedAmount: parsed.fundedAmount,
    priority: parsed.priority,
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
