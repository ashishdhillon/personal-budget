import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  rent,
  rentRow,
  result,
  saveButton,
  savedMonth,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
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

describe("ReconcilePage — fixed amounts changed but not the result", () => {
  it.each([
    ["a month saved with a result", result, true],
    ["a month saved without one", undefined, false],
  ])("can update %s", async (_name, savedResult, isComplete) => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(isComplete),
      expenses: [rent],
    });
    vi.mocked(getReconciliation).mockResolvedValue({
      ...savedMonth,
      result: savedResult,
    });
    renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
  });
});

describe("ReconcilePage — a fixed expense deleted after a save", () => {
  it("doesn't count as an unsaved change", async () => {
    vi.mocked(saveReconciliation).mockImplementation(() => {
      mockUseReconciliation.mockReturnValue(reconciliationState(true));
      return Promise.resolve({ ...savedMonth, expenseAmounts: { rent: 1900 } });
    });
    renderPage();
    await waitFor(checkingInput);
    enterChecking("5000");
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(
        screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.saving) ??
          screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges),
      ).toBeNull();
    });
  });
});

describe("ReconcilePage — an expense that stops or starts being fixed", () => {
  it("doesn't count as an unsaved change after a failed save", async () => {
    vi.mocked(getReconciliation).mockResolvedValue(savedMonth);
    vi.mocked(saveReconciliation).mockImplementation(() => {
      mockUseReconciliation.mockReturnValue(reconciliationState(true));
      return Promise.reject(new Error("offline"));
    });
    renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    fireEvent.click(saveButton());
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.saveError);
    expect(
      screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges),
    ).toBeNull();
  });

  it("starts a varying expense's input from the saved amount", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      expenses: [{ ...rent, isFixed: false }],
    });
    vi.mocked(getReconciliation).mockResolvedValue(savedMonth);
    renderPage();
    expect(await screen.findByDisplayValue("1800")).toBeDefined();
  });
});

describe("ReconcilePage — when changed fixed amounts can't be saved yet", () => {
  it.each([
    ["today's result is incomplete", reconciliationState(false)],
    [
      "figures are refreshing",
      { ...reconciliationState(true), isRefreshing: true },
    ],
    [
      "the cards couldn't be refreshed",
      { ...reconciliationState(true), cardsRefreshFailed: true },
    ],
  ])("doesn't offer to while %s", async (_name, state) => {
    mockUseReconciliation.mockReturnValue({ ...state, expenses: [rent] });
    vi.mocked(getReconciliation).mockResolvedValue({ ...savedMonth, result });
    renderPage();
    expect((await waitFor(saveButton)).disabled).toBe(true);
  });
});

describe("ReconcilePage — a month saved without a result that now has one", () => {
  it("shows the current amount, which the result uses", async () => {
    vi.mocked(getReconciliation).mockResolvedValue({
      ...savedMonth,
      result: undefined,
    });
    renderPage();
    await waitFor(checkingInput);
    expect(rentRow()).toContain(`$1,900.00${COPY.editButton}`);
  });
});

describe("ReconcilePage — an amount entered during a save", () => {
  it("is kept when the save finishes", async () => {
    let finishSave: (month: Reconciliation) => void = () => undefined;
    vi.mocked(getReconciliation).mockResolvedValue(savedMonth);
    vi.mocked(saveReconciliation).mockImplementation(() => {
      mockUseReconciliation.mockReturnValue({
        ...reconciliationState(true),
        expenses: [{ ...rent, isFixed: false }],
      });
      return new Promise((resolve) => {
        finishSave = resolve;
      });
    });
    renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(saveReconciliation).toHaveBeenCalled();
    });
    // Another edit renders the page with the changed expense.
    enterChecking("5001");
    fireEvent.change(await screen.findByDisplayValue("1800"), {
      target: { value: "1750" },
    });
    finishSave({ ...savedMonth, expenseAmounts: { rent: 1900 } });
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges);
    expect(screen.getByDisplayValue("1750")).toBeDefined();
  });
});
