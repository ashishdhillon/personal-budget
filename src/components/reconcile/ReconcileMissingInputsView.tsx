"use client";

import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { DataCompletenessResult } from "@/lib/reconciliation/data-completeness";

import { RECONCILE_MISSING_INPUTS_VIEW_COPY as COPY } from "./ReconcileMissingInputsView.copy";

export interface ReconcileMissingInputsViewProps {
  accounts: ReconciliationAccount[];
  completeness: DataCompletenessResult;
  expenses: ReconciliationExpense[];
  holdings: InvestmentAccount[];
  /** The ledgers hold investment money but no holdings are set up. */
  holdingsNeeded?: boolean;
  missingHoldingIds: string[];
}

export function ReconcileMissingInputsView({
  accounts,
  completeness,
  expenses,
  holdings,
  holdingsNeeded = false,
  missingHoldingIds,
}: ReconcileMissingInputsViewProps) {
  const missingAccounts = accounts.filter((a) =>
    completeness.missingAccountIds.includes(a.id),
  );
  const missingExpenses = expenses.filter((e) =>
    completeness.missingExpenseIds.includes(e.id),
  );
  const missingHoldings = holdings.filter((h) =>
    missingHoldingIds.includes(h.id),
  );

  return (
    <section role="status" className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">{COPY.heading}</h2>
      <p className="text-muted-foreground">
        {accounts.length === 0 ? COPY.noAccounts : COPY.body}
      </p>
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
