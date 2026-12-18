import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import { countedExpenses } from "@/lib/reconciliation/counted-expenses";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/stored-entries";

/** What a month was worked out from as it closes, and the outcome. */
export interface ClosedMonthSource {
  accounts: ReconciliationAccount[];
  cards: CreditCard[];
  entries: ReconciliationEntryValues;
  expenses: ReconciliationExpense[];
  holdings: InvestmentAccount[];
  outcome: ReconciliationOutcome;
  posture: Posture;
}

/**
 * The month as fixed history: each row it listed, with its name and the value
 * it counted at, and its outcome. Every bill that counts toward a target is
 * kept at the amount the outcome used (`countedExpenses`).
 */
export function buildClosedMonth(
  {
    accounts,
    cards,
    entries,
    expenses,
    holdings,
    outcome,
    posture,
  }: ClosedMonthSource,
  closedAt: Date,
): ClosedMonth {
  return {
    accounts: accounts
      .filter((a) => CASH_TIERS.has(a.tier))
      .map(({ id, name }) => ({
        balance: entries.accountBalances[id],
        id,
        name,
      })),
    alreadyInvested: entries.alreadyInvestedThisMonth,
    cards: cards.map(({ id, name }) => ({
      ...entries.cardBalances[id],
      id,
      name,
    })),
    closedAt,
    expenses: countedExpenses(entries.expenseAmounts, expenses),
    holdings: holdings.map(({ id, name }) => ({
      balance: entries.holdingBalances[id],
      id,
      name,
    })),
    outcome,
    posture,
  };
}
