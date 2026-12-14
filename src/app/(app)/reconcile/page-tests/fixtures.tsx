import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";

import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { makeReconciliationResult } from "@/lib/reconciliation/fixtures";

import ReconcilePage from "../page";

export const result = makeReconciliationResult({ recommendedInvestment: 410 });

export function reconciliationState(complete: boolean) {
  return {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
    ],
    cards: [],
    cardsRefreshFailed: false,
    error: undefined,
    expenses: [],
    hasNoLedgers: false,
    holdings: [],
    isLoading: false,
    isRefreshing: false,
    loadedCards: [{ id: "visa", name: "Visa" }],
    outcome: {
      completeness: {
        isComplete: complete,
        missingAccountIds: complete ? [] : ["a1"],
        missingExpenseIds: [],
      },
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: complete ? result : undefined,
    },
    posture: Posture.Balanced,
  };
}

export function renderPage(setup?: (queryClient: QueryClient) => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  setup?.(queryClient);
  render(
    <QueryClientProvider client={queryClient}>
      <ReconcilePage />
    </QueryClientProvider>,
  );
  return queryClient;
}

export function checkingInput(): HTMLInputElement {
  return screen.getByLabelText(
    RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
  );
}
