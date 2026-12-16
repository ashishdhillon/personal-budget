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
import type { SavedResultDifference } from "@/lib/reconciliation/saved-month-status";

export interface ReconcileOutcomeViewProps {
  accounts: ReconciliationAccount[];
  cards: CreditCard[];
  hasNoLedgers?: boolean;
  holdings: InvestmentAccount[];
  outcome: ReconciliationOutcome;
  posture: Posture;
  /** The saved month or the cards may be out of date. */
  refreshFailed?: boolean;
  /** Set when the result is the saved one and today's would differ. */
  savedResultDifference?: SavedResultDifference;
}

/** The month's recommendation, or what is still needed to work it out. */
export function ReconcileOutcomeView({
  accounts,
  cards,
  hasNoLedgers = false,
  holdings,
  outcome,
  posture,
  refreshFailed = false,
  savedResultDifference,
}: ReconcileOutcomeViewProps) {
  const { result } = outcome;

  return (
    <div className="space-y-3">
      {refreshFailed && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.refreshFailed}
        </p>
      )}
      {savedResultDifference !== undefined && (
        <div className="text-sm text-muted-foreground">
          <p>{COPY.savedResultDiffers}</p>
          {savedResultDifference === "canUpdate" && !refreshFailed && (
            <p>{COPY.saveToUpdate}</p>
          )}
        </div>
      )}
      {(result === undefined || savedResultDifference === "needsValues") && (
        <ReconcileMissingInputsView
          accounts={accounts}
          cards={cards}
          completeness={outcome.completeness}
          holdings={holdings}
          holdingsNeeded={outcome.holdingsNeeded}
          isUpdate={savedResultDifference === "needsValues"}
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
          // Today's estimates don't describe a saved result that differs.
          estimatedBillCount={
            savedResultDifference === undefined
              ? outcome.estimatedExpenseIds.length
              : 0
          }
          holdings={holdings}
          posture={savedResultDifference === undefined ? posture : undefined}
          result={result}
        />
      )}
    </div>
  );
}
