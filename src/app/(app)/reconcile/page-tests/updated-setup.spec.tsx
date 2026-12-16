import { onlineManager } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  result,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_MISSING_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileMissingInputsView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_OUTCOME_VIEW_COPY } from "@/components/reconcile/ReconcileOutcomeView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import {
  makeReconciliation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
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

/** The month as saved, with no entries edited and a result unlike today's. */
const savedMonth = makeReconciliation({
  accountBalances: {},
  alreadyInvestedThisMonth: 0,
  cardBalances: {},
  expenseAmounts: {},
  holdingBalances: {},
  month: currentReconciliationMonth(),
  result: makeReconciliationResult({ recommendedInvestment: 320 }),
});

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(true));
  vi.mocked(getReconciliation).mockResolvedValue(savedMonth);
  vi.mocked(saveReconciliation).mockResolvedValue({ ...savedMonth, result });
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.clearAllMocks();
});

function saveButton() {
  return screen.getByRole<HTMLButtonElement>("button", {
    name: RECONCILE_SAVE_BAR_VIEW_COPY.save,
  });
}

describe("ReconcilePage — today's setup would change a saved month", () => {
  it("saves today's result for the current month", async () => {
    renderPage();
    fireEvent.click(await waitFor(saveButton));
    await waitFor(() => {
      expect(vi.mocked(saveReconciliation).mock.lastCall?.[1].result).toEqual(
        result,
      );
    });
  });

  it("drops the note once the month is updated", async () => {
    renderPage();
    fireEvent.click(await waitFor(saveButton));
    await waitFor(() => {
      expect(
        screen.queryByText(RECONCILE_OUTCOME_VIEW_COPY.savedResultDiffers),
      ).toBeNull();
    });
  });

  it("leaves a past month as it was saved", async () => {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
      }),
    );
    await screen.findByText(RECONCILE_OUTCOME_VIEW_COPY.savedResultDiffers);
    expect(saveButton().disabled).toBe(true);
  });

  it("doesn't offer an update while today's result is incomplete", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(false));
    renderPage();
    expect((await waitFor(saveButton)).disabled).toBe(true);
  });

  it("lists the values today's setup needs under the saved result's note", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(false));
    renderPage();
    expect(
      await screen.findByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.heading),
    ).toBeDefined();
  });

  it("waits for a refresh before offering an update", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      isRefreshing: true,
    });
    renderPage();
    expect((await waitFor(saveButton)).disabled).toBe(true);
  });

  it("keeps listing the values needed during a refresh", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(false),
      isRefreshing: true,
    });
    renderPage();
    expect(
      await screen.findByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.heading),
    ).toBeDefined();
  });

  it("doesn't offer an update when the cards couldn't be refreshed", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      cardsRefreshFailed: true,
    });
    renderPage();
    expect((await waitFor(saveButton)).disabled).toBe(true);
  });

  it("doesn't offer an update when the saved month couldn't be refreshed", async () => {
    const queryClient = renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries());
    await waitFor(() => {
      expect(saveButton().disabled).toBe(true);
    });
  });

  it("says when the saved month couldn't be refreshed", async () => {
    const queryClient = renderPage();
    await waitFor(saveButton);
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    await act(() => queryClient.refetchQueries());
    expect(
      await screen.findByText(RECONCILE_OUTCOME_VIEW_COPY.refreshFailed),
    ).toBeDefined();
  });

  it("doesn't offer an update while the saved month is being refreshed", async () => {
    const queryClient = renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    vi.mocked(getReconciliation).mockReturnValue(new Promise(() => undefined));
    act(() => {
      void queryClient.refetchQueries();
    });
    await waitFor(() => {
      expect(saveButton().disabled).toBe(true);
    });
  });

  it("doesn't offer an update while that refresh waits for the network", async () => {
    const queryClient = renderPage();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    onlineManager.setOnline(false);
    act(() => {
      void queryClient.refetchQueries();
    });
    await waitFor(() => {
      expect(saveButton().disabled).toBe(true);
    });
  });
});
