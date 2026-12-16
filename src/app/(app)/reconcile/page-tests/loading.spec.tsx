import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  reconciliationState,
  renderPage,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY } from "@/components/reconcile/ReconcileDiscardChangesDialogView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { savedReconciliationQueryKey } from "@/hooks/use-saved-reconciliation";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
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
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(),
  ReconciliationConflictError: class extends Error {},
  saveReconciliation: vi.fn(),
}));

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  vi.mocked(getReconciliation).mockResolvedValue(undefined);
  vi.mocked(saveReconciliation).mockResolvedValue(makeReconciliation());
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function lastEntries(): unknown {
  return mockUseReconciliation.mock.lastCall?.[2];
}

describe("ReconcilePage — loading a month", () => {
  it("loads the month's saved entries", async () => {
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: { a1: 1800 },
        alreadyInvestedThisMonth: 60,
        cardBalances: { rewards: { statementBalance: 310, totalBalance: 450 } },
        expenseAmounts: { e1: 90 },
        holdingBalances: { h1: 4000 },
      }),
    );
    renderPage();
    await waitFor(() => {
      expect(lastEntries()).toEqual({
        accountBalances: { a1: 1800 },
        alreadyInvestedThisMonth: 60,
        cardBalances: { rewards: { statementBalance: 310, totalBalance: 450 } },
        expenseAmounts: { e1: 90 },
        holdingBalances: { h1: 4000 },
      });
    });
  });

  it("requests the current month's saved entries", async () => {
    renderPage();
    await waitFor(() => {
      expect(vi.mocked(getReconciliation)).toHaveBeenCalledWith(
        currentReconciliationMonth(),
      );
    });
  });

  it("keeps the inputs when a later refetch fails", async () => {
    const queryClient = renderPage();
    await waitFor(checkingInput);
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries());
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(checkingInput()).toBeDefined();
  });

  it("reloads a saved month opened again before another month loaded", async () => {
    const saved = makeReconciliation({ accountBalances: { a1: 1800 } });
    vi.mocked(getReconciliation).mockImplementation((month) =>
      month === currentReconciliationMonth()
        ? Promise.resolve(saved)
        : new Promise(() => undefined),
    );
    renderPage();
    await waitFor(checkingInput);
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.nextMonth,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
      }),
    );
    await waitFor(() => {
      expect(checkingInput().value).toBe("1800");
    });
  });

  it("shows the load error when the month fails to load", async () => {
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toBe(
        RECONCILE_VIEW_COPY.loadError,
      );
    });
  });

  it("hides Save when the month fails to load", async () => {
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    await waitFor(() => screen.getByRole("alert"));
    expect(
      screen.queryByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    ).toBeNull();
  });

  it("loads the month from fresh data rather than a stale cached copy", async () => {
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({ accountBalances: { a1: 2200 } }),
    );
    renderPage((queryClient) => {
      queryClient.setQueryData(
        savedReconciliationQueryKey("uid-1", currentReconciliationMonth()),
        null,
      );
    });
    await waitFor(() => {
      expect(checkingInput().value).toBe("2200");
    });
  });

  it("clears the entered values when the month changes", async () => {
    renderPage();
    fireEvent.change(await waitFor(checkingInput), {
      target: { value: "500" },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.nextMonth,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY.actionDiscard,
      }),
    );
    await waitFor(() => {
      expect(lastEntries()).toEqual({
        accountBalances: {},
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
      });
    });
  });
});
