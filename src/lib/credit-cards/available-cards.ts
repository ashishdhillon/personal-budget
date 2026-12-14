import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import {
  expenseTypeFor,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";

/**
 * `cardId`, unless the cards have loaded and none has that id. `cards` is
 * undefined until they load, when the card can't be checked and is kept.
 */
export function availableCardId(
  cardId: string | undefined,
  cards: CreditCard[] | undefined,
): string | undefined {
  return cards === undefined || cards.some(({ id }) => id === cardId)
    ? cardId
    : undefined;
}

/**
 * The expenses, with any charged to a card that no longer exists counted as
 * not charged to one. Deleting a card unlinks its expenses, but a stale tab can
 * still save one against it, and it would then count toward nothing.
 */
export function unlinkMissingCards(
  expenses: ReconciliationExpense[],
  cards: CreditCard[] | undefined,
): ReconciliationExpense[] {
  return expenses.map((expense) =>
    availableCardId(expense.cardId, cards) === expense.cardId
      ? expense
      : { ...expense, cardId: undefined, type: expenseTypeFor(undefined) },
  );
}
