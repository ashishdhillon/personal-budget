import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  opened,
  openMonth,
  reconciliationState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY as DIALOG_COPY } from "@/components/reconcile/ReconcileDiscardChangesDialogView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import {
  currentReconciliationMonth,
  shiftReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";
import { getReconciliation } from "@/services/reconciliations";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: () => reconciliationState(true),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(),
  ReconciliationConflictError: class extends Error {},
  saveReconciliation: vi.fn(),
}));

const lastMonth = shiftReconciliationMonth(currentReconciliationMonth(), -1);

beforeEach(() => {
  vi.mocked(getReconciliation).mockImplementation((month) =>
    Promise.resolve(
      month === lastMonth
        ? { ...opened, accountBalances: { a1: 4100 }, month }
        : opened,
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function stepBack() {
  fireEvent.click(
    screen.getByRole("button", {
      name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
    }),
  );
}

describe("ReconcilePage — changing month", () => {
  it("doesn't ask when the values are the saved ones", async () => {
    await openMonth();
    stepBack();
    await waitFor(() => {
      expect(checkingInput().value).toBe("4100");
    });
  });

  it("keeps the changed values when the user stays", async () => {
    await openMonth();
    enterChecking("5500");
    stepBack();
    fireEvent.click(
      screen.getByRole("button", { name: DIALOG_COPY.actionStay }),
    );
    expect(checkingInput().value).toBe("5500");
  });

  it("opens the other month when the changes are discarded", async () => {
    await openMonth();
    enterChecking("5500");
    stepBack();
    fireEvent.click(
      screen.getByRole("button", { name: DIALOG_COPY.actionDiscard }),
    );
    await waitFor(() => {
      expect(checkingInput().value).toBe("4100");
    });
  });

  it("doesn't ask while a month is still loading", async () => {
    await openMonth();
    vi.mocked(getReconciliation).mockImplementation(
      () => new Promise<Reconciliation>(() => undefined),
    );
    stepBack();
    stepBack();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
