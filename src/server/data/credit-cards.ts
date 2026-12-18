import { z } from "zod";

import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  type CreditCard,
  creditCardToFirebase,
  firebaseToCreditCard,
} from "@/lib/firebase/schema/credit-cards";
import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

/**
 * Server-side credit card data access over the Firebase Admin SDK, shared by
 * the HTTP endpoints (UI) and, later, MCP tools. Scoped to a `uid` derived from
 * a verified identity.
 */

function userRef(uid: string) {
  return getAdminDatabase().ref(`users/${uid}`);
}

export async function listCreditCards(uid: string): Promise<CreditCard[]> {
  const snapshot = await userRef(uid).child("creditCards").get();
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection("creditCards", snapshot.val(), firebaseToCreditCard);
}

export async function createCreditCard(
  uid: string,
  input: Omit<CreditCard, "id">,
): Promise<CreditCard> {
  const newRef = userRef(uid).child("creditCards").push();
  if (!newRef.key) {
    throw new Error("Failed to generate credit card key");
  }
  await newRef.set(creditCardToFirebase(input));
  return { id: newRef.key, ...input };
}

/** Updates the card; `undefined` if there is no such card. */
export async function updateCreditCard(
  uid: string,
  id: string,
  input: Omit<CreditCard, "id">,
): Promise<CreditCard | undefined> {
  const cardRef = userRef(uid).child(`creditCards/${id}`);
  if (!(await cardRef.get()).exists()) {
    return undefined;
  }
  await cardRef.update(creditCardToFirebase(input));
  return { id, ...input };
}

// All that deleting a card needs of an expense, so one that is unreadable for
// another reason is still moved off the card.
const ChargedToCardSchema = z.object({ cardId: z.string() });

/**
 * Deletes the card and, in the same write, moves the expenses charged to it
 * back to Short-term, so none points at a missing card. Months saved with the
 * card keep its balances.
 */
export async function deleteCreditCard(uid: string, id: string): Promise<void> {
  const snapshot = await userRef(uid).child("reconciliationExpenses").get();
  const expenses = storedCollection("reconciliationExpenses", snapshot.val());
  const updates: Record<string, unknown> = { [`creditCards/${id}`]: null };
  for (const [expenseId, expense] of Object.entries(expenses)) {
    if (ChargedToCardSchema.safeParse(expense).data?.cardId === id) {
      updates[`reconciliationExpenses/${expenseId}/cardId`] = null;
      updates[`reconciliationExpenses/${expenseId}/type`] =
        ReconciliationExpenseType.StatementBalance;
    }
  }
  await userRef(uid).update(updates);
}
