"use client";

import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { DataCompletenessResult } from "@/lib/reconciliation/data-completeness";

import { RECONCILE_MISSING_INPUTS_VIEW_COPY as COPY } from "./ReconcileMissingInputsView.copy";

export interface ReconcileMissingInputsViewProps {
  accounts: ReconciliationAccount[];
  cards: CreditCard[];
  completeness: DataCompletenessResult;
  expenses: ReconciliationExpense[];
  holdings: InvestmentAccount[];
  /** The ledgers hold investment money but no holdings are set up. */
  holdingsNeeded?: boolean;
  /** A saved result is showing, and the values are needed to update it. */
  isUpdate?: boolean;
  missingCardIds: string[];
  missingHoldingIds: string[];
}

export function ReconcileMissingInputsView({
  accounts,
  cards,
  completeness,
  expenses,
  holdings,
  holdingsNeeded = false,
  isUpdate = false,
  missingCardIds,
  missingHoldingIds,
}: ReconcileMissingInputsViewProps) {
  const missingAccounts = accounts.filter((a) =>
    completeness.missingAccountIds.includes(a.id),
  );
  const missingCards = cards.filter((c) => missingCardIds.includes(c.id));
  const missingExpenses = expenses.filter((e) =>
    completeness.missingExpenseIds.includes(e.id),
  );
  const missingHoldings = holdings.filter((h) =>
    missingHoldingIds.includes(h.id),
  );
  const hasMissingValues =
    missingAccounts.length > 0 ||
    missingCards.length > 0 ||
    missingExpenses.length > 0 ||
    missingHoldings.length > 0;

  return (
    <section role="status" className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">{COPY.heading}</h2>
      {accounts.length === 0 && (
        <p className="text-muted-foreground">{COPY.noAccounts}</p>
      )}
      {accounts.length > 0 && hasMissingValues && (
        <p className="text-muted-foreground">
          {isUpdate ? COPY.bodyUpdate : COPY.body}
        </p>
      )}
      {holdingsNeeded && (
        <p className="text-muted-foreground">{COPY.noHoldings}</p>
      )}
      {missingAccounts.length > 0 && (
        <div>
          <h3 className="font-medium">{COPY.accountsLabel}</h3>
          <ul aria-label={COPY.accountsLabel} className="list-disc pl-5">
            {missingAccounts.map((account) => (
              <li key={account.id}>{account.name}</li>
            ))}
          </ul>
        </div>
      )}
      {missingExpenses.length > 0 && (
        <div>
          <h3 className="font-medium">{COPY.expensesLabel}</h3>
          <ul aria-label={COPY.expensesLabel} className="list-disc pl-5">
            {missingExpenses.map((expense) => (
              <li key={expense.id}>{expense.name}</li>
            ))}
          </ul>
        </div>
      )}
      {missingCards.length > 0 && (
        <div>
          <h3 className="font-medium">{COPY.cardsLabel}</h3>
          <ul aria-label={COPY.cardsLabel} className="list-disc pl-5">
            {missingCards.map((card) => (
              <li key={card.id}>{card.name}</li>
            ))}
          </ul>
        </div>
      )}
      {missingHoldings.length > 0 && (
        <div>
          <h3 className="font-medium">{COPY.holdingsLabel}</h3>
          <ul aria-label={COPY.holdingsLabel} className="list-disc pl-5">
            {missingHoldings.map((holding) => (
              <li key={holding.id}>{holding.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
