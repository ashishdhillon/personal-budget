import { z } from "zod";

import { calendarDaySchema } from "@/lib/calendar-day";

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

const FirebaseSavingsGoalClosedPeriodSchema = z.object({
  closedAt: calendarDaySchema,
  reopenedAt: calendarDaySchema,
});

// A setting added later goes in as an optional field: older entries lack it,
// and the settings in force then are its default.
const FirebaseSavingsGoalSettingsSchema = z.object({
  priority: z.number(),
  targetAmount: z.number(),
});

// A goal's funding is derived from its ledger (`computeLedgerGoalFunding`), so
// it is not stored. A `fundedAmount` saved before that is ignored.
export const FirebaseBudgetLedgerSavingsGoalSchema = z.object({
  name: z.string(),
  targetAmount: z.number(),
  priority: z.number(),
  // Absent on goals saved before it existed; see `isGoalOpenOn`.
  createdAt: calendarDaySchema.optional(),
  purchases: z.record(z.string(), FirebaseSavingsGoalPurchaseSchema).optional(),
  // Absent on goals saved before kinds existed; see the converter.
  kind: z.enum(SAVINGS_GOAL_KINDS).optional(),
  closedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  // Keyed by the period's `closedAt`.
  closedPeriods: z
    .record(z.string(), FirebaseSavingsGoalClosedPeriodSchema)
    .optional(),
  // A deleted goal is kept, hidden, so its past funding still replays.
  deletedAt: calendarDaySchema.optional(),
  movedGoalId: z.string().optional(),
  // The `transferId` of the transfer that brought the goal to this ledger.
  arrivalTransferId: z.string().optional(),
  // Keyed by the calendar day each change took effect; see `goalSettingsOn`.
  priorSettings: z
    .record(calendarDaySchema, FirebaseSavingsGoalSettingsSchema)
    .optional(),
});

export type FirebaseSavingsGoalPurchase = z.infer<
  typeof FirebaseSavingsGoalPurchaseSchema
>;

export type FirebaseBudgetLedgerSavingsGoal = z.infer<
  typeof FirebaseBudgetLedgerSavingsGoalSchema
>;
