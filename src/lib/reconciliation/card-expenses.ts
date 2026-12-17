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

/**
 * The card's total balance: as entered, or the statement balance when the total
 * is blank. Mid-cycle there is only one balance to enter, so a blank total
 * means nothing is pending beyond it.
 */
export function cardTotalBalance(
  balances: CardBalances | undefined,
): number | undefined {
  return balances?.totalBalance ?? balances?.statementBalance;
}

/** The card's total is blank, so it counts as the entered statement balance. */
export function isCardTotalAssumed(
  balances: CardBalances | undefined,
): boolean {
  return (
    balances?.totalBalance === undefined &&
    balances?.statementBalance !== undefined
  );
}

/** Ids of the cards whose statement balance is still to enter. */
export function missingCardIds(
  cards: CreditCard[],
  cardBalances: Record<string, CardBalances | undefined>,
): string[] {
  return cards
    .filter(({ id }) => cardBalances[id]?.statementBalance === undefined)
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
      totalBalance: cardTotalBalance(cardBalances[id]) ?? 0,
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
