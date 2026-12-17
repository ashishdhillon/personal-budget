import { z } from "zod";

/**
 * Input contract for `PATCH /api/reconciliations/{month}`: the inputs that
 * changed, each set to its new value or to `null` to clear it. Fields not named
 * are left as they are, so the last write to each field wins. The month comes
 * from the path, and `updatedAt` is set server-side.
 */

// An id is used as an RTDB key, so it must be a legal single path segment.
const idSchema = z
  .string()
  .min(1)
  .regex(/^[^.$#[\]/]+$/, "id must be a valid RTDB key");

const amountSchema = z.number().nullable();

const amountsPatchSchema = z.record(idSchema, amountSchema);

// A bill's amount can't be negative, matching its input on /reconcile.
const nonNegativeAmountsPatchSchema = z.record(
  idSchema,
  z.number().nonnegative().nullable(),
);

export const reconciliationPatchSchema = z
  .object({
    accountBalances: amountsPatchSchema.optional(),
    alreadyInvestedThisMonth: z.number().nonnegative().nullable().optional(),
    cardBalances: z
      .record(
        idSchema,
        z
          .object({
            statementBalance: amountSchema.optional(),
            totalBalance: amountSchema.optional(),
          })
          .strict(),
      )
      .optional(),
    expenseAmounts: nonNegativeAmountsPatchSchema.optional(),
    holdingBalances: amountsPatchSchema.optional(),
  })
  .strict();

export type ReconciliationPatch = z.infer<typeof reconciliationPatchSchema>;

/**
 * The patch as RTDB paths under the month's record, for one multi-path update:
 * `null` removes a value, and a card's record goes once both balances have.
 */
export function patchPaths(
  patch: ReconciliationPatch,
): Record<string, number | null> {
  const { alreadyInvestedThisMonth, cardBalances, ...amounts } = patch;
  return {
    ...Object.fromEntries(
      Object.entries(amounts).flatMap(([group, values]) =>
        Object.entries(values).map(([id, value]) => [`${group}/${id}`, value]),
      ),
    ),
    ...Object.fromEntries(
      Object.entries(cardBalances ?? {}).flatMap(([id, balances]) =>
        Object.entries(balances).map(([field, value]) => [
          `cardBalances/${id}/${field}`,
          value,
        ]),
      ),
    ),
    ...(alreadyInvestedThisMonth !== undefined
      ? { alreadyInvestedThisMonth }
      : {}),
  };
}
