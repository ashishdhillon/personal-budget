import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  rent,
  rentRow,
  saveButton,
  savedMonth,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { updateReconciliationExpense } from "@/services/reconciliation-expenses";
import {
  getReconciliation,
  saveReconciliation,
} from "@/services/reconciliations";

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
  updateReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(),
  ReconciliationConflictError: class extends Error {},
  saveReconciliation: vi.fn(),
}));

beforeEach(() => {
  mockUseReconciliation.mockReturnValue({
    ...reconciliationState(true),
    expenses: [rent],
  });
  vi.mocked(getReconciliation).mockResolvedValue(undefined);
  vi.mocked(saveReconciliation).mockResolvedValue(savedMonth);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function savedAmounts() {
  return vi.mocked(saveReconciliation).mock.lastCall?.[1].expenseAmounts;
}

describe("ReconcilePage — fixed expenses in a month never saved", () => {
  it("doesn't count a fixed expense as an unsaved change", async () => {
    renderPage();
    expect((await waitFor(saveButton)).disabled).toBe(true);
  });

  it("saves the expense's amount with the month", async () => {
    renderPage();
    await waitFor(checkingInput);
    enterChecking("5000");
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(savedAmounts()).toEqual({ rent: 1900 });
    });
  });
});

describe("ReconcilePage — a fixed expense changed since the month was saved", () => {
  beforeEach(() => {
    vi.mocked(getReconciliation).mockResolvedValue(savedMonth);
  });

  it("keeps showing the saved amount", async () => {
    renderPage();
    await waitFor(() => {
      expect(rentRow()).toContain(`$1,800.00${COPY.editButton}`);
    });
  });

  it("says what the expense is now", async () => {
    renderPage();
    expect(await screen.findByText(COPY.expenseNow("$1,900.00"))).toBeDefined();
  });

  it("doesn't count the difference as an unsaved change", async () => {
    renderPage();
    await waitFor(saveButton);
    expect(
      screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges),
    ).toBeNull();
  });

  it("doesn't keep the saved amount for the result", async () => {
    renderPage();
    await waitFor(checkingInput);
    expect(mockUseReconciliation.mock.lastCall?.[2]).toMatchObject({
      keptExpenseAmounts: undefined,
    });
  });

  it("uses the current amount when the month is updated", async () => {
    renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(savedAmounts()).toEqual({ rent: 1900 });
    });
  });

  it("shows the current amount once another value is edited", async () => {
    renderPage();
    await waitFor(checkingInput);
    enterChecking("5100");
    expect(rentRow()).toContain(`$1,900.00${COPY.editButton}`);
  });
});

describe("ReconcilePage — a fixed expense changed since a past month was saved", () => {
  async function openPastMonth() {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
      }),
    );
    await waitFor(checkingInput);
  }

  beforeEach(() => {
    vi.mocked(getReconciliation).mockImplementation((month) =>
      Promise.resolve({ ...savedMonth, month }),
    );
  });

  it("doesn't offer to save the month unedited", async () => {
    await openPastMonth();
    expect(saveButton().disabled).toBe(true);
  });

  it("still shows the saved amount once another value is edited", async () => {
    await openPastMonth();
    enterChecking("5100");
    expect(rentRow()).toContain(`$1,800.00${COPY.editButton}`);
  });

  it("works out the result from the saved amount", async () => {
    await openPastMonth();
    expect(mockUseReconciliation.mock.lastCall?.[2]).toMatchObject({
      keptExpenseAmounts: { rent: 1800 },
    });
  });

  it("saves the same amount again", async () => {
    await openPastMonth();
    enterChecking("5100");
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(savedAmounts()).toEqual({ rent: 1800 });
    });
  });

  it("uses the current amount when none was saved", async () => {
    vi.mocked(getReconciliation).mockResolvedValue({
      ...savedMonth,
      expenseAmounts: {},
    });
    await openPastMonth();
    enterChecking("5100");
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(savedAmounts()).toEqual({ rent: 1900 });
    });
  });
});

describe("ReconcilePage — editing a fixed expense", () => {
  async function editRent(amount: string) {
    renderPage();
    await waitFor(checkingInput);
    enterChecking("5000");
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
    expect(checkingInput().value).toBe("5000");
  });
});
