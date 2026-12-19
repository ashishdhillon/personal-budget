import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";

import ReconcilePage from "@/app/(app)/reconcile/[[...month]]/page";
import { reconcileHref } from "@/components/reconcile/reconcile-href";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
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

// Stands in for the Next.js router, which follows `history.pushState`.
vi.mock("next/navigation", () => ({
  usePathname: () =>
    useSyncExternalStore(onPushState, () => window.location.pathname),
  useRouter: () => ({ replace: vi.fn() }),
}));

function onPushState(notify: () => void) {
  const pushState = window.history.pushState.bind(window.history);
  const spy = vi
    .spyOn(window.history, "pushState")
    .mockImplementation((...args) => {
      pushState(...args);
      notify();
    });
  return () => {
    spy.mockRestore();
  };
}

export const result = makeReconciliationResult({ recommendedInvestment: 410 });

export function reconciliationState(complete: boolean) {
  return {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
    ],
    cards: [],
    error: undefined,
    expenses: [],
    hasNoLedgers: false,
    hasUnreadableHolding: false,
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
    refreshFailed: false,
  };
}

/** `useStoredReconciliation`'s result once the month has loaded. */
export function storedState(data: Reconciliation | null) {
  return { data, error: undefined, isLoading: false };
}

/**
 * Renders the page, open on `month` if given; `rerender` renders it again, as
 * new data would, and `queryClient` is the page's cache.
 */
export function renderPage(month?: string) {
  window.history.replaceState(
    null,
    "",
    month === undefined ? "/reconcile" : reconcileHref(month),
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  // A new element each time, so React renders the page again.
  const page = () => (
    <QueryClientProvider client={queryClient}>
      <ReconcilePage />
    </QueryClientProvider>
  );
  const { rerender } = render(page());
  return {
    queryClient,
    rerender: () => {
      rerender(page());
    },
  };
}

export function checkingInput(): HTMLInputElement {
  return screen.getByLabelText(
    RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
  );
}

export function enterChecking(value: string) {
  fireEvent.change(checkingInput(), { target: { value } });
}

export const rent: ReconciliationExpense = {
  id: "rent",
  isFixed: true,
  name: "Rent",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 1900,
};

/** The current month, with Checking entered at 5000. */
export const storedMonth = makeReconciliation({
  accountBalances: { a1: 5000 },
  alreadyInvestedThisMonth: undefined,
  cardBalances: {},
  expenseAmounts: {},
  holdingBalances: {},
  month: currentReconciliationMonth(),
  updatedAt: new Date("2026-12-10T18:00:00.000Z"),
});

/** The text of Rent's row, since the results can show the same amounts. */
export function rentRow() {
  return screen
    .getByRole("button", {
      name: RECONCILE_FIXED_EXPENSE_VIEW_COPY.editAriaLabel("Rent"),
    })
    .closest("li")?.textContent;
}
