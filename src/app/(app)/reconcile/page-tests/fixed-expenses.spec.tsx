import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  rent,
  rentRow,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { updateReconciliationExpense } from "@/services/reconciliation-expenses";
import { patchReconciliation } from "@/services/reconciliations";

const mockUseReconciliation = vi.fn();
const mockUseStoredReconciliation = vi.fn();

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: (...args: unknown[]): unknown =>
    mockUseReconciliation(...args),
}));

vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: (...args: unknown[]): unknown =>
    mockUseStoredReconciliation(...args),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
  updateReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  patchReconciliation: vi.fn(),
}));

beforeEach(() => {
  mockUseReconciliation.mockReturnValue({
    ...reconciliationState(true),
    expenses: [rent],
  });
  mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
  vi.mocked(patchReconciliation).mockResolvedValue(new Date());
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReconcilePage — fixed expenses", () => {
  it("shows a fixed expense at its own amount", () => {
    renderPage();
    expect(rentRow()).toContain("$1,900.00");
  });

  it("shows a past month's fixed expense at its own amount too", () => {
    renderPage();
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
      }),
    );
    expect(rentRow()).toContain("$1,900.00");
  });

  it("never stores a fixed expense's amount", () => {
    renderPage();
    enterChecking("5200");
    fireEvent.blur(checkingInput());
    expect(vi.mocked(patchReconciliation).mock.lastCall?.[1]).toEqual({
      accountBalances: { a1: 5200 },
    });
  });
});

describe("ReconcilePage — editing a fixed expense", () => {
  async function editRent(amount: string) {
    renderPage();
    enterChecking("5200");
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editAriaLabel("Rent") }),
    );
    fireEvent.change(
      screen.getByLabelText(EDIT_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: amount } },
    );
    vi.mocked(updateReconciliationExpense).mockImplementation(() => {
      mockUseReconciliation.mockReturnValue({
        ...reconciliationState(true),
        expenses: [{ ...rent, typicalAmount: Number(amount) }],
      });
      return Promise.resolve();
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: EDIT_EXPENSE_DIALOG_COPY.submitButton,
      }),
    );
    await waitFor(() => {
      expect(
        screen.queryByLabelText(EDIT_EXPENSE_DIALOG_COPY.amountLabel),
      ).toBeNull();
    });
  }

  it("updates the expense", async () => {
    await editRent("2000");
    expect(updateReconciliationExpense).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      "rent",
      expect.objectContaining({ isFixed: true, typicalAmount: 2000 }),
    );
  });

  it("shows the new amount", async () => {
    await editRent("2000");
    expect(rentRow()).toContain("$2,000.00");
  });

  it("keeps what was already entered", async () => {
    await editRent("2000");
    expect(checkingInput().value).toBe("5200");
  });
});
