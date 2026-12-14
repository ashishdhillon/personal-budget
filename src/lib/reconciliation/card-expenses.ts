import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";

/** What a card adds to each tier target. */
export interface CardSplit {
  /** Not billed yet: kept in Reserve for the next bill. */
  pending: number;
  /** Still owed on the statement: kept in Short-term to pay it. */
  statement: number;
}

/**
 * Splits a card's balances between the bill to pay now and the next one. A
 * total below the statement balance means the statement is partly paid, so the
 * total is what is left to pay. A card in credit owes nothing.
 */
export function splitCardBalances({
  statementBalance,
  totalBalance,
}: {
  statementBalance: number;
  totalBalance: number;
}): CardSplit {
  const owed = Math.max(totalBalance, 0);
  const statement = Math.min(Math.max(statementBalance, 0), owed);
  return { pending: owed - statement, statement };
}

/** Ids of the cards with either balance still to enter. */
export function missingCardIds(
  cards: CreditCard[],
  cardBalances: Record<string, CardBalances | undefined>,
): string[] {
  return cards
    .filter(({ id }) => {
      const balances = cardBalances[id];
      return (
        balances?.statementBalance === undefined ||
        balances.totalBalance === undefined
      );
    })
    .map(({ id }) => id);
}

/**
 * The cards' balances as virtual expenses, so they reach the tier targets the
 * same way any expense does: the statement in Short-term and pending charges in
 * Reserve.
 */
export function cardExpenses(
  cards: CreditCard[],
  cardBalances: Record<string, CardBalances | undefined>,
): ReconciliationExpense[] {
  return cards.flatMap(({ id, name }) => {
    const { pending, statement } = splitCardBalances({
      statementBalance: cardBalances[id]?.statementBalance ?? 0,
      totalBalance: cardBalances[id]?.totalBalance ?? 0,
    });
    // ":" never appears in a stored expense's id, so these can't clash.
    return [
      {
        id: `card:${id}:statement`,
        name,
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: statement,
      },
      {
        id: `card:${id}:pending`,
        name,
        type: ReconciliationExpenseType.RunningBalance,
        typicalAmount: pending,
      },
    ];
  });
}
