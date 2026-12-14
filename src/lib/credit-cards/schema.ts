import { z } from "zod";

/** Input contract for adding or renaming a credit card. */
export const creditCardInputSchema = z.object({
  name: z.string().trim().min(1),
});

export type CreditCardInput = z.infer<typeof creditCardInputSchema>;

// An id is used as an RTDB key, so it must be a legal single path segment.
export const creditCardIdSchema = z
  .string()
  .min(1)
  .regex(/^[^.$#[\]/]+$/, "id must be a valid RTDB key");
