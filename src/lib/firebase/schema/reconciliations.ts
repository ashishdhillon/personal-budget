import { z } from "zod";

import { parseIsoTimestamp } from "@/lib/dates";

/**
 * A month's reconciliation inputs: the values entered on /reconcile, each saved
 * as it is entered. Stored at `users/{uid}/reconciliations/{YYYY-MM}`, one
 * record per month. Results are never stored: they are derived from these
 * inputs and the current setup (`deriveMonth`).
 *
 * Every field is optional, so a partly entered month is a valid record and a
 * new field can be added without a migration. Keys the schema doesn't know,
 * such as the `savedAt` and `result` of months saved before inputs were saved
 * as entered, are dropped on read.
 */

const amountsSchema = z.record(z.string(), z.number());

// Either balance is absent while the month is only partly entered.
const cardBalancesSchema = z.object({
  statementBalance: z.number().optional(),
  totalBalance: z.number().optional(),
});

const FirebaseReconciliationSchema = z.object({
  accountBalances: amountsSchema.optional(),
  alreadyInvestedThisMonth: z.number().optional(),
  cardBalances: z.record(z.string(), cardBalancesSchema).optional(),
  expenseAmounts: amountsSchema.optional(),
  holdingBalances: amountsSchema.optional(),
  updatedAt: z.iso.datetime().optional(),
});

export type FirebaseReconciliation = z.infer<
  typeof FirebaseReconciliationSchema
>;

/** A credit card's balances for a month; money owed is positive. */
export type CardBalances = z.infer<typeof cardBalancesSchema>;

export interface Reconciliation {
  /** Entered cash-account balances, keyed by `ReconciliationAccount` id. */
  accountBalances: Record<string, number>;
  /** Absent until entered; the engine counts that as nothing invested. */
  alreadyInvestedThisMonth?: number;
  /** Entered card balances, keyed by `CreditCard` id. */
  cardBalances: Record<string, CardBalances>;
  /**
   * Entered expense amounts, keyed by `ReconciliationExpense` id. A fixed
   * expense's amount comes from the expense and is never stored here.
   */
  expenseAmounts: Record<string, number>;
  /** Entered holding balances, keyed by `InvestmentAccount` id. */
  holdingBalances: Record<string, number>;
  /** `YYYY-MM` */
  month: string;
  /** When an input was last written; absent on a record that predates it. */
  updatedAt?: Date;
}

export function firebaseToReconciliation(
  month: string,
  data: unknown,
): Reconciliation {
  const parsed = FirebaseReconciliationSchema.parse(data);
  return {
    accountBalances: parsed.accountBalances ?? {},
    ...(parsed.alreadyInvestedThisMonth !== undefined
      ? { alreadyInvestedThisMonth: parsed.alreadyInvestedThisMonth }
      : {}),
    cardBalances: parsed.cardBalances ?? {},
    expenseAmounts: parsed.expenseAmounts ?? {},
    holdingBalances: parsed.holdingBalances ?? {},
    month,
    ...(parsed.updatedAt !== undefined
      ? { updatedAt: parseIsoTimestamp(parsed.updatedAt) }
      : {}),
  };
}
