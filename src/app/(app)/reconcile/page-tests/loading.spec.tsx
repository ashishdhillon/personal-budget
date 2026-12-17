import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_SAVE_STATUS_VIEW_COPY } from "@/components/reconcile/ReconcileSaveStatusView.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { dateTimeFormatter } from "@/lib/dates";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  currentReconciliationMonth,
  shiftReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";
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

// Last month's hints read the store too; kept out so each call here is the
// shown month's.
vi.mock("@/hooks/use-past-month-values", () => ({
  usePastMonthValues: () => ({
    isLoading: false,
    values: { expenseAmounts: {}, statementBalances: {} },
  }),
}));

vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: (...args: unknown[]): unknown =>
    mockUseStoredReconciliation(...args),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(() => Promise.resolve(null)),
  getReconciliationStatus: vi.fn(() =>
    Promise.resolve({ hasEnded: false, reconciliation: null }),
  ),
  patchReconciliation: vi.fn(),
}));

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  mockUseStoredReconciliation.mockReturnValue(storedState(null));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function lastEntries(): unknown {
  return mockUseReconciliation.mock.lastCall?.[2];
}

describe("ReconcilePage — loading a month", () => {
  it("works out the month from its stored inputs", () => {
    mockUseStoredReconciliation.mockReturnValue(
      storedState(
        makeReconciliation({
          accountBalances: { a1: 1800 },
          alreadyInvestedThisMonth: 60,
          cardBalances: { rewards: { totalBalance: 450 } },
          expenseAmounts: { e1: 90 },
          holdingBalances: { h1: 4000 },
        }),
      ),
    );
    renderPage();
    expect(lastEntries()).toEqual({
      accountBalances: { a1: 1800 },
      alreadyInvestedThisMonth: 60,
      cardBalances: { rewards: { totalBalance: 450 } },
      expenseAmounts: { e1: 90 },
      holdingBalances: { h1: 4000 },
    });
  });

  it("counts an amount already invested not yet entered as nothing", () => {
    mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
    renderPage();
    expect(lastEntries()).toMatchObject({ alreadyInvestedThisMonth: 0 });
  });

  it("opens the current month", () => {
    renderPage();
    expect(mockUseStoredReconciliation).toHaveBeenCalledWith(
      "uid-1",
      currentReconciliationMonth(),
    );
  });

  it("shows the stored values in the inputs", () => {
    mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
    renderPage();
    expect(checkingInput().value).toBe("5,000.00");
  });

  it("says when the inputs were last updated", () => {
    mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
    renderPage();
    expect(
      screen.getByText(
        RECONCILE_SAVE_STATUS_VIEW_COPY.lastUpdated(
          dateTimeFormatter.format(storedMonth.updatedAt),
        ),
      ),
    ).toBeDefined();
  });

  it("says when nothing has been entered for the month", () => {
    renderPage();
    expect(
      screen.getByText(RECONCILE_SAVE_STATUS_VIEW_COPY.notEntered),
    ).toBeDefined();
  });

  it("shows a value entered elsewhere as it arrives", () => {
    mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
    const { rerender } = renderPage();
    mockUseStoredReconciliation.mockReturnValue(
      storedState({ ...storedMonth, accountBalances: { a1: 6200 } }),
    );
    rerender();
    expect(checkingInput().value).toBe("6,200.00");
  });

  it("shows a value entered elsewhere over one saved here once stored", async () => {
    const storedAt = new Date("2026-12-12T09:00:00.000Z");
    vi.mocked(patchReconciliation).mockResolvedValue(storedAt);
    mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
    const { rerender } = renderPage();
    fireEvent.change(checkingInput(), { target: { value: "5200" } });
    fireEvent.blur(checkingInput());
    await waitFor(() => {
      expect(patchReconciliation).toHaveBeenCalledOnce();
    });
    mockUseStoredReconciliation.mockReturnValue(
      storedState({
        ...storedMonth,
        accountBalances: { a1: 5200 },
        updatedAt: storedAt,
      }),
    );
    rerender();
    mockUseStoredReconciliation.mockReturnValue(
      storedState({
        ...storedMonth,
        accountBalances: { a1: 6200 },
        updatedAt: new Date("2026-12-12T10:00:00.000Z"),
      }),
    );
    rerender();
    expect(checkingInput().value).toBe("6,200.00");
  });

  it("waits for the month's inputs before showing any", () => {
    mockUseStoredReconciliation.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
    });
    renderPage();
    expect(screen.getByText(RECONCILE_VIEW_COPY.loading)).toBeDefined();
  });

  it("shows the load error when the month fails to load", () => {
    mockUseStoredReconciliation.mockReturnValue({
      data: undefined,
      error: new Error("offline"),
      isLoading: false,
    });
    renderPage();
    expect(screen.getByRole("alert").textContent).toBe(
      RECONCILE_VIEW_COPY.loadError,
    );
  });

  it("opens the next month's inputs", async () => {
    renderPage();
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.nextMonth,
      }),
    );
    await waitFor(() => {
      expect(mockUseStoredReconciliation).toHaveBeenLastCalledWith(
        "uid-1",
        shiftReconciliationMonth(currentReconciliationMonth(), 1),
      );
    });
  });
});
