import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import ReconcilePage from "@/app/(app)/reconcile/page";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import {
  makeReconciliation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import { getReconciliation } from "@/services/reconciliations";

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
    loadedCards: [{ id: "rewards", name: "Rewards Card" }],
    outcome: {
      completeness: {
        isComplete: complete,
        missingAccountIds: complete ? [] : ["a1"],
      },
      estimatedExpenseIds: [],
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

export const rent: ReconciliationExpense = {
  id: "rent",
  isFixed: true,
  name: "Rent",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 1900,
};

/** Saved when the rent was $1,800, with a result unlike today's. */
export const savedMonth = makeReconciliation({
  accountBalances: { a1: 5000 },
  alreadyInvestedThisMonth: 0,
  cardBalances: {},
  expenseAmounts: { rent: 1800 },
  holdingBalances: {},
  month: currentReconciliationMonth(),
  result: makeReconciliationResult({ recommendedInvestment: 320 }),
});

export function saveButton() {
  return screen.getByRole<HTMLButtonElement>("button", {
    name: RECONCILE_SAVE_BAR_VIEW_COPY.save,
  });
}

export function enterChecking(value: string) {
  fireEvent.change(checkingInput(), { target: { value } });
}

/** The text of Rent's row, since the results can show the same amounts. */
export function rentRow() {
  return screen
    .getByRole("button", {
      name: RECONCILE_FIXED_EXPENSE_VIEW_COPY.editAriaLabel("Rent"),
    })
    .closest("li")?.textContent;
}

/** The month as the page opens it, with Checking at 5000. */
export const opened: Reconciliation = {
  ...savedMonth,
  expenseAmounts: {},
  result,
};

/** The month saved again from another device, with Checking at 6200. */
export const savedElsewhere: Reconciliation = {
  ...opened,
  accountBalances: { a1: 6200 },
  savedAt: new Date(opened.savedAt.getTime() + 60_000),
};

export async function openMonth(): Promise<QueryClient> {
  const queryClient = renderPage();
  await waitFor(checkingInput);
  return queryClient;
}

/** Refreshes the saved month, as returning to the tab does. */
export async function refreshTo(
  queryClient: QueryClient,
  saved: Reconciliation,
) {
  vi.mocked(getReconciliation).mockResolvedValue(saved);
  await queryClient.refetchQueries({ queryKey: ["reconciliation"] });
}
