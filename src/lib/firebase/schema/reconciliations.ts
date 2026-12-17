import { z } from "zod";

import { parseIsoTimestamp } from "@/lib/dates";
import {
  type ClosedMonth,
  firebaseToClosedMonth,
} from "@/lib/firebase/schema/closed-months";
import { reportUnreadableRecord } from "@/lib/firebase/schema/unreadable-records";

/**
 * A month's reconciliation inputs: the values entered on /reconcile, each saved
 * as it is entered. Stored at `users/{uid}/reconciliations/{YYYY-MM}`, one
 * record per month. Results are never stored: they are derived from these
 * inputs and the current setup (`deriveMonth`) until the month has ended, when
 * the server keeps it as fixed history in `closed` (see `ClosedMonth`).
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
  // Read by `firebaseToClosedMonth`.
  closed: z.unknown().optional(),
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
  /** The month as it closed; absent while it is still open. */
  closed?: ClosedMonth;
  /**
   * The month has closed, but its snapshot can't be read (a shape this code
   * doesn't know). It stays closed and its inputs stay readable.
   */
  closedUnreadable?: true;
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

// A snapshot that fails to read never hides the month's inputs, and the month
// still reads as closed, so it is never closed over or edited again.
function closedFields(
  month: string,
  data: unknown,
): Pick<Reconciliation, "closed" | "closedUnreadable"> {
  if (data === undefined) return {};
  try {
    return { closed: firebaseToClosedMonth(data) };
  } catch (error) {
    reportUnreadableRecord(`reconciliations/${month}/closed`, error);
    return { closedUnreadable: true };
  }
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
    ...closedFields(month, parsed.closed),
    expenseAmounts: parsed.expenseAmounts ?? {},
    holdingBalances: parsed.holdingBalances ?? {},
    month,
    ...(parsed.updatedAt !== undefined
      ? { updatedAt: parseIsoTimestamp(parsed.updatedAt) }
      : {}),
  };
}
