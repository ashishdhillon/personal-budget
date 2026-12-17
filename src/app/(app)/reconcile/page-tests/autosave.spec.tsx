import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_INVESTMENT_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileInvestmentInputsView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_SAVE_STATUS_VIEW_COPY } from "@/components/reconcile/ReconcileSaveStatusView.copy";
import { SAVE_DEBOUNCE_MS } from "@/lib/reconciliation/input-draft-store";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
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
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(() => Promise.resolve(null)),
  getReconciliationStatus: vi.fn(() =>
    Promise.resolve({ hasEnded: false, reconciliation: null }),
  ),
  patchReconciliation: vi.fn(),
}));

const month = currentReconciliationMonth();
const storedAt = new Date("2026-12-12T09:00:00.000Z");

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
  vi.mocked(patchReconciliation).mockResolvedValue(storedAt);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

function alreadyInvestedInput(): HTMLInputElement {
  return screen.getByLabelText(
    RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
  );
}

describe("ReconcilePage — saving as values are entered", () => {
  it("saves an entered balance once typing pauses", () => {
    vi.useFakeTimers();
    renderPage();
    enterChecking("5200");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS);
    });
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: false },
    );
  });

  it("drops the cached investments figures once an edit is saved", async () => {
    vi.useFakeTimers();
    const { queryClient } = renderPage();
    const summaryKey = ["investments-summary", "uid-1", month];
    queryClient.setQueryData(summaryKey, { stale: true });
    enterChecking("5200");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS);
    });
    expect(queryClient.getQueryData(summaryKey)).toBeUndefined();
  });

  it("waits while typing goes on", () => {
    vi.useFakeTimers();
    renderPage();
    enterChecking("52");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    });
    enterChecking("5200");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    });
    expect(patchReconciliation).not.toHaveBeenCalled();
  });

  it("saves at once when focus leaves the inputs", () => {
    renderPage();
    enterChecking("5200");
    fireEvent.blur(checkingInput());
    expect(patchReconciliation).toHaveBeenCalledOnce();
  });

  it("clears the stored value when an input is emptied", () => {
    renderPage();
    enterChecking("");
    fireEvent.blur(checkingInput());
    expect(vi.mocked(patchReconciliation).mock.lastCall?.[1]).toEqual({
      accountBalances: { a1: null },
    });
  });

  it("sends the waiting fields together", () => {
    renderPage();
    enterChecking("5200");
    fireEvent.change(alreadyInvestedInput(), { target: { value: "40" } });
    fireEvent.blur(alreadyInvestedInput());
    expect(vi.mocked(patchReconciliation).mock.lastCall?.[1]).toEqual({
      accountBalances: { a1: 5200 },
      alreadyInvestedThisMonth: 40,
    });
  });

  it("works out the month from an edit before it is saved", () => {
    renderPage();
    enterChecking("5200");
    expect(mockUseReconciliation.mock.lastCall?.[2]).toMatchObject({
      accountBalances: { a1: 5200 },
    });
  });

  it("keeps showing the entered value while it saves", () => {
    vi.mocked(patchReconciliation).mockReturnValue(
      new Promise(() => undefined),
    );
    renderPage();
    enterChecking("5200");
    fireEvent.blur(checkingInput());
    expect(checkingInput().value).toBe("5,200.00");
  });

  it("says it is saving", () => {
    vi.mocked(patchReconciliation).mockReturnValue(
      new Promise(() => undefined),
    );
    renderPage();
    enterChecking("5200");
    expect(
      screen.getByText(RECONCILE_SAVE_STATUS_VIEW_COPY.saving),
    ).toBeDefined();
  });

  it("says Saved once the value is stored", async () => {
    renderPage();
    enterChecking("5200");
    fireEvent.blur(checkingInput());
    expect(
      // The status announcement, not the mark beside the input, which also says it.
      await screen.findByText(RECONCILE_SAVE_STATUS_VIEW_COPY.saved, {
        selector: "[role=status]",
      }),
    ).toBeDefined();
  });

  it("saves a waiting value before changing month", () => {
    renderPage();
    enterChecking("5200");
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.nextMonth,
      }),
    );
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: false },
    );
  });

  it("saves a waiting value as the page is closed, in a request that outlives it", () => {
    renderPage();
    enterChecking("5200");
    window.dispatchEvent(new Event("pagehide"));
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: true },
    );
  });

  it("sends a failed value again on leaving the page", async () => {
    vi.useFakeTimers();
    vi.mocked(patchReconciliation).mockRejectedValueOnce(new Error("offline"));
    renderPage();
    enterChecking("5200");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS);
    });
    cleanup();
    expect(patchReconciliation).toHaveBeenLastCalledWith(
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: true },
    );
  });
});
