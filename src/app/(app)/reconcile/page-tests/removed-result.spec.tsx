import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { getReconciliation } from "@/services/reconciliations";

import {
  checkingInput,
  enterChecking,
  opened,
  reconciliationState,
  renderPage,
} from "./fixtures";

const mockUseReconciliation = vi.fn();

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: (...args: unknown[]): unknown =>
    mockUseReconciliation(...args),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(),
  ReconciliationConflictError: class extends Error {},
  saveReconciliation: vi.fn(),
}));

/** A card was added since the month was saved, and has no balance in it. */
function cardAddedState() {
  const state = reconciliationState(false);
  return {
    ...state,
    cards: [{ id: "visa", name: "Visa" }],
    outcome: {
      ...state.outcome,
      completeness: { ...state.outcome.completeness, missingAccountIds: [] },
      missingCardIds: ["visa"],
    },
  };
}

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(cardAddedState());
  // The older month was saved complete, with a result.
  vi.mocked(getReconciliation).mockResolvedValue(opened);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function openPreviousMonth() {
  renderPage();
  fireEvent.click(
    await screen.findByRole("button", {
      name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
    }),
  );
  await waitFor(checkingInput);
}

describe("ReconcilePage — changing an older complete month after a card was added", () => {
  it("warns that saving removes the month's result", async () => {
    await openPreviousMonth();
    enterChecking("5100");
    expect(
      await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.removesResult),
    ).toBeDefined();
  });

  it("doesn't warn while nothing is edited", async () => {
    await openPreviousMonth();
    expect(
      screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.removesResult),
    ).toBeNull();
  });
});
