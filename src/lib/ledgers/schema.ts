import { z } from "zod";

import { calendarDaySchema, isTodaySomewhere } from "@/lib/dates";

/**
 * Shared input contracts for ledger writes, validated identically at every
 * boundary — the HTTP endpoints the UI calls and the MCP tools agents call.
 * The field validators are exported so the MCP tools (which also carry an `id`)
 * can compose them without redefining the rules. The inferred types are
 * structurally compatible with `CreateLedgerInput` / `UpdateLedgerInput` in
 * `@/lib/types`, except that an update body also carries `changedOn`, the day
 * a new cash cap applies from, which the client service adds.
 */

const ledgerName = z.string().trim().min(1);
const ledgerCashCap = z.number().nonnegative();

export const ledgerIdSchema = z
  .string()
  .min(1)
  .regex(/^[^/]+$/, "id must be a single path segment");

export const createLedgerSchema = z.object({
  name: ledgerName,
  cashCap: ledgerCashCap.optional(),
});

export const ledgerUpdateFields = {
  name: ledgerName.optional(),
  cashCap: ledgerCashCap.nullable().optional(),
  // The calendar day the change is made, in the user's timezone: a new cash
  // cap applies from this day on, and earlier days keep the cap they had.
  changedOn: calendarDaySchema.optional(),
};

export const updateLedgerSchema = z
  .object(ledgerUpdateFields)
  .refine((data) => data.name !== undefined || data.cashCap !== undefined, {
    error: "At least one field must be provided",
  })
  .refine(
    (data) => data.cashCap === undefined || data.changedOn !== undefined,
    {
      error: "changedOn is required when changing the cash cap",
      path: ["changedOn"],
    },
  )
  // The server can't know the user's timezone, so this bounds a change's
  // date to about a day either side: it can't reach further back into days
  // already settled, or further ahead.
  .refine(
    (data) =>
      data.cashCap === undefined ||
      data.changedOn === undefined ||
      isTodaySomewhere(data.changedOn, new Date()),
    { error: "changedOn must be today", path: ["changedOn"] },
  );

export type CreateLedgerBody = z.infer<typeof createLedgerSchema>;
export type UpdateLedgerBody = z.infer<typeof updateLedgerSchema>;
