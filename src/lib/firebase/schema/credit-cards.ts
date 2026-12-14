import { z } from "zod";

/**
 * A credit card: an account that holds money owed, stored apart from the cash
 * accounts so it can never count toward a cash total. Its balances are entered
 * each month and saved with that month's reconciliation.
 */

const FirebaseCreditCardSchema = z.object({
  name: z.string(),
});

export type FirebaseCreditCard = z.infer<typeof FirebaseCreditCardSchema>;

export interface CreditCard {
  id: string;
  name: string;
}

export function creditCardToFirebase(
  card: Omit<CreditCard, "id">,
): FirebaseCreditCard {
  return { name: card.name };
}

export function firebaseToCreditCard(id: string, data: unknown): CreditCard {
  const parsed = FirebaseCreditCardSchema.parse(data);
  return { id, name: parsed.name };
}
