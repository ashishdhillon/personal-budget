import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { EXPENSE_CARD_FIELD_COPY } from "@/components/expenses/ExpenseCardField.copy";
import { CREATE_EXPENSE_DIALOG_COPY } from "@/components/reconcile/CreateExpenseDialog.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { createReconciliationExpense } from "@/services/reconciliation-expenses";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: () => reconciliationState(false),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
}));

vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: () => storedState(null),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(() => Promise.resolve(null)),
  getReconciliationStatus: vi.fn(() =>
    Promise.resolve({ hasEnded: false, reconciliation: null }),
  ),
  patchReconciliation: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReconcilePage — new expense", () => {
  it("creates an expense charged to a card", async () => {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: RECONCILE_VIEW_COPY.actionNewExpense,
      }),
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Gym" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "40" } },
    );
    fireEvent.change(screen.getByLabelText(EXPENSE_CARD_FIELD_COPY.label), {
      target: { value: "rewards" },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: CREATE_EXPENSE_DIALOG_COPY.submitButton,
      }),
    );
    await waitFor(() => {
      expect(createReconciliationExpense).toHaveBeenCalledExactlyOnceWith(
        "uid-1",
        expect.objectContaining({ cardId: "rewards", name: "Gym" }),
      );
    });
  });
});
