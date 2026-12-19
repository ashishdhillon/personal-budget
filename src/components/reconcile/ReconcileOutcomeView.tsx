"use client";

import Link from "next/link";

import { ReconcileMissingInputsView } from "@/components/reconcile/ReconcileMissingInputsView";
import { RECONCILE_OUTCOME_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileOutcomeView.copy";
import { ReconcileResultsView } from "@/components/reconcile/ReconcileResultsView";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";

export interface ReconcileOutcomeViewProps {
  accounts: Pick<ReconciliationAccount, "id" | "name">[];
  cards: Pick<CreditCard, "id" | "name">[];
  hasNoLedgers?: boolean;
  /** A holding couldn't be read, so there is no recommendation. */
  hasUnreadableHolding?: boolean;
  holdings: Pick<InvestmentAccount, "id" | "name">[];
  /** The month has closed, so a missing input can no longer be entered. */
  isClosed?: boolean;
  outcome: ReconciliationOutcome;
  posture: Posture;
  /** The ledger figures or cards shown are the last good ones. */
  refreshFailed?: boolean;
}

/** The month's recommendation, or what is still needed to work it out. */
export function ReconcileOutcomeView({
  accounts,
  cards,
  hasNoLedgers = false,
  hasUnreadableHolding = false,
  holdings,
  isClosed = false,
  outcome,
  posture,
  refreshFailed = false,
}: ReconcileOutcomeViewProps) {
  const { result } = outcome;

  return (
    <div className="space-y-3">
      {refreshFailed && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.refreshFailed}
        </p>
      )}
      {result === undefined && (
        <ReconcileMissingInputsView
          accounts={accounts}
          cards={cards}
          completeness={outcome.completeness}
          hasUnreadableHolding={hasUnreadableHolding}
          holdings={holdings}
          holdingsNeeded={outcome.holdingsNeeded}
          isClosed={isClosed}
          missingCardIds={outcome.missingCardIds}
          missingHoldingIds={outcome.missingHoldingIds}
        />
      )}
      {result !== undefined && hasNoLedgers && (
        <p className="text-sm">
          <Link href="/ledgers" className="text-primary hover:underline">
            {COPY.noLedgers}
          </Link>
        </p>
      )}
      {result !== undefined && (
        <ReconcileResultsView
          estimatedBillCount={outcome.estimatedExpenseIds.length}
          holdings={holdings}
          posture={posture}
          result={result}
        />
      )}
    </div>
  );
}
