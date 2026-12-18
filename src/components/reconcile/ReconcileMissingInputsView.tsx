"use client";

import { RECONCILE_MISSING_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileMissingInputsView.copy";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { DataCompletenessResult } from "@/lib/reconciliation/data-completeness";

export interface ReconcileMissingInputsViewProps {
  accounts: Pick<ReconciliationAccount, "id" | "name">[];
  cards: Pick<CreditCard, "id" | "name">[];
  completeness: DataCompletenessResult;
  /** A holding couldn't be read, so there is no recommendation. */
  hasUnreadableHolding?: boolean;
  holdings: Pick<InvestmentAccount, "id" | "name">[];
  /** The ledgers hold investment money but no holdings are set up. */
  holdingsNeeded?: boolean;
  /** The month closed without a result, so nothing can be entered now. */
  isClosed?: boolean;
  missingCardIds: string[];
  missingHoldingIds: string[];
}

export function ReconcileMissingInputsView({
  accounts,
  cards,
  completeness,
  hasUnreadableHolding = false,
  holdings,
  holdingsNeeded = false,
  isClosed = false,
  missingCardIds,
  missingHoldingIds,
}: ReconcileMissingInputsViewProps) {
  const missingAccounts = accounts.filter((a) =>
    completeness.missingAccountIds.includes(a.id),
  );
  const missingCards = cards.filter((c) => missingCardIds.includes(c.id));
  const missingHoldings = holdings.filter((h) =>
    missingHoldingIds.includes(h.id),
  );
  const hasMissingValues =
    missingAccounts.length > 0 ||
    missingCards.length > 0 ||
    missingHoldings.length > 0;

  const text = isClosed ? COPY.closed : COPY;

  return (
    <section role="status" className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">{text.heading}</h2>
      {accounts.length === 0 && (
        <p className="text-muted-foreground">{text.noAccounts}</p>
      )}
      {accounts.length > 0 && hasMissingValues && (
        <p className="text-muted-foreground">{text.body}</p>
      )}
      {hasUnreadableHolding && (
        <p className="text-muted-foreground">{COPY.unreadableHolding}</p>
      )}
      {holdingsNeeded && !hasUnreadableHolding && (
        <p className="text-muted-foreground">{text.noHoldings}</p>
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
