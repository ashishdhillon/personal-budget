import { z } from "zod";

import { type CalendarDay, calendarDaySchema } from "@/lib/calendar-day";
import { type OrderKey, orderKeySchema } from "@/lib/ledgers/order-key";

export enum BudgetLedgerTransactionType {
  Deposit = "deposit",
  Expense = "expense",
}

const FirebaseBudgetLedgerTransactionSchema = z.object({
  type: z.enum(BudgetLedgerTransactionType),
  date: calendarDaySchema,
  amount: z.number(),
  description: z.string(),
  createdAt: z.iso.datetime(),
  order: orderKeySchema,
  goalId: z.string().optional(),
  notes: z.string().optional(),
});

export type FirebaseBudgetLedgerTransaction = z.infer<
  typeof FirebaseBudgetLedgerTransactionSchema
>;

export interface BudgetLedgerTransaction {
  id: string;
  ledgerId: string;
  type: BudgetLedgerTransactionType;
  /** The calendar day the user picked, as `YYYY-MM-DD`. */
  date: CalendarDay;
  amount: number;
  description: string;
  /** When the transaction was entered, set once on save. */
  createdAt: Date;
  /**
   * Orders transactions that share a `date`. Set on save, and again when the
   * date changes, to sort after the rest of the day.
   */
  order: OrderKey;
  /** The savings goal this expense was a purchase for, when it was one. */
  goalId?: string;
  /** Longer detail kept with the expense, such as a receipt or booking reference. */
  notes?: string;
}

/** A transaction as the user enters it, before it is saved. */
export type NewBudgetLedgerTransaction = Omit<
  BudgetLedgerTransaction,
  "id" | "ledgerId" | "createdAt" | "order"
>;

/**
 * Throws when `date` is not a `YYYY-MM-DD` calendar day or `order` is not an
 * order key.
 */
export function budgetLedgerTransactionToFirebase(
  transaction: Omit<BudgetLedgerTransaction, "id" | "ledgerId">,
): FirebaseBudgetLedgerTransaction {
  return {
    type: transaction.type,
    date: calendarDaySchema.parse(transaction.date),
    amount: transaction.amount,
    description: transaction.description,
    createdAt: transaction.createdAt.toISOString(),
    order: orderKeySchema.parse(transaction.order),
    ...(transaction.goalId !== undefined ? { goalId: transaction.goalId } : {}),
    ...(transaction.notes !== undefined ? { notes: transaction.notes } : {}),
  };
}

export function firebaseToBudgetLedgerTransaction(
  id: string,
  ledgerId: string,
  data: unknown,
): BudgetLedgerTransaction {
  const parsed = FirebaseBudgetLedgerTransactionSchema.parse(data);
  return {
    id,
    ledgerId,
    type: parsed.type,
    date: parsed.date,
    amount: parsed.amount,
    description: parsed.description,
    createdAt: new Date(parsed.createdAt),
    order: parsed.order,
    ...(parsed.goalId !== undefined ? { goalId: parsed.goalId } : {}),
    ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
  };
}
