import { z } from "zod";

/** Where the money for an expense is kept until it is paid. */
export enum ReconciliationExpenseType {
  /** Covered elsewhere, so it counts toward no tier target. */
  NotSetAside = "not-set-aside",
  /** Kept in reserve. */
  RunningBalance = "running-balance",
  /** Kept in short-term cash. */
  StatementBalance = "statement-balance",
}

const FirebaseReconciliationExpenseSchema = z.object({
  cardId: z.string().optional(),
  isFixed: z.boolean().optional(),
  name: z.string(),
  type: z.enum(ReconciliationExpenseType),
  typicalAmount: z.number(),
});

export type FirebaseReconciliationExpense = z.infer<
  typeof FirebaseReconciliationExpenseSchema
>;

export interface ReconciliationExpense {
  /**
   * The credit card the expense is charged to. The card's own balances cover
   * it, so its type is `NotSetAside`.
   */
  cardId?: string;
  id: string;
  /**
   * The amount is the same every month, so /reconcile doesn't ask for it.
   * Absent on expenses saved before the setting, which count as varying.
   */
  isFixed?: boolean;
  name: string;
  type: ReconciliationExpenseType;
  typicalAmount: number;
}

/**
 * How an expense counts: one charged to a card is covered by the card's
 * balances, and every other one is paid from short-term cash. `RunningBalance`,
 * and `NotSetAside` without a card, remain only on expenses saved before cards
 * existed.
 */
export function expenseTypeFor(
  cardId: string | undefined,
): ReconciliationExpenseType {
  return cardId === undefined
    ? ReconciliationExpenseType.StatementBalance
    : ReconciliationExpenseType.NotSetAside;
}

/** Whether the expense still has a type that can no longer be chosen. */
export function hasReplacedType(
  expense: Pick<ReconciliationExpense, "cardId" | "type">,
): boolean {
  return expense.type !== expenseTypeFor(expense.cardId);
}

export function reconciliationExpenseToFirebase(
  expense: Omit<ReconciliationExpense, "id">,
): FirebaseReconciliationExpense {
  return {
    ...(expense.cardId !== undefined ? { cardId: expense.cardId } : {}),
    ...(expense.isFixed !== undefined ? { isFixed: expense.isFixed } : {}),
    name: expense.name,
    type: expense.type,
    typicalAmount: expense.typicalAmount,
  };
}

export function firebaseToReconciliationExpense(
  id: string,
  data: unknown,
): ReconciliationExpense {
  const parsed = FirebaseReconciliationExpenseSchema.parse(data);
  return {
    ...(parsed.cardId !== undefined ? { cardId: parsed.cardId } : {}),
    id,
    ...(parsed.isFixed !== undefined ? { isFixed: parsed.isFixed } : {}),
    name: parsed.name,
    // A tab from before cards existed can change the type and leave the card.
    type:
      parsed.cardId !== undefined
        ? ReconciliationExpenseType.NotSetAside
        : parsed.type,
    typicalAmount: parsed.typicalAmount,
  };
}
