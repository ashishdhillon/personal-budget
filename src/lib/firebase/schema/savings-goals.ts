import { z } from "zod";

/**
 * How a goal is paid for: a single-purchase goal closes when its purchase is
 * recorded; a multi-purchase goal stays open until the user closes it.
 */
export const SAVINGS_GOAL_KINDS = ["multi", "single"] as const;
export type SavingsGoalKind = (typeof SAVINGS_GOAL_KINDS)[number];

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
  // Absent on goals saved before kinds existed; see the converter.
  kind: z.enum(SAVINGS_GOAL_KINDS).optional(),
  closedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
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
  kind: SavingsGoalKind;
  /**
   * The calendar day the goal closed, as `YYYY-MM-DD`; absent while it is
   * open. A closed goal keeps its purchases but takes no part in funding, and
   * its `priority` is no longer meaningful.
   */
  closedAt?: string;
}

/** Whether the goal is still open: taking funding and purchases. */
export function isGoalOpen(goal: Pick<BudgetLedgerSavingsGoal, "closedAt">) {
  return goal.closedAt === undefined;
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
    kind: goal.kind,
    ...(goal.closedAt !== undefined ? { closedAt: goal.closedAt } : {}),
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
    // A goal saved before kinds existed stayed open across purchases, so one
    // with purchases reads as multi-purchase.
    kind:
      parsed.kind ??
      (Object.keys(parsed.purchases ?? {}).length > 0 ? "multi" : "single"),
    ...(parsed.closedAt !== undefined ? { closedAt: parsed.closedAt } : {}),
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
