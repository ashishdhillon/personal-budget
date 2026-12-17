import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_FIELD_SAVE_VIEW_COPY as FIELD_COPY } from "@/components/reconcile/ReconcileFieldSaveView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { SAVE_FAILURE_TOAST_COPY as COPY } from "@/components/reconcile/save-failure-toast.copy";
import { Toaster } from "@/components/ui/sonner";
import { formatIsoMonthLong } from "@/lib/dates";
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
const failedText = COPY.failed(formatIsoMonthLong(month));
const savedAt = new Date("2026-12-12T09:00:00.000Z");
const retryChecking = FIELD_COPY.retry("Checking");

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
  render(<Toaster />);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Enters Checking and leaves the field, which saves it at once.
function enterAndSave() {
  enterChecking("5200");
  fireEvent.blur(checkingInput());
}

describe("ReconcilePage — a save that fails", () => {
  it("shows a toast naming the month", async () => {
    vi.mocked(patchReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    enterAndSave();
    expect(await screen.findByText(failedText)).toBeDefined();
  });

  it("keeps the value that failed to save in its input", async () => {
    vi.mocked(patchReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    enterAndSave();
    await screen.findByText(failedText);
    expect(checkingInput().value).toBe("5,200.00");
  });

  it("sends the month's failed value again on retry", async () => {
    vi.mocked(patchReconciliation)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(savedAt);
    renderPage();
    enterAndSave();
    fireEvent.click(await screen.findByRole("button", { name: COPY.retry }));
    expect(vi.mocked(patchReconciliation).mock.calls[1]).toEqual([
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: false },
    ]);
  });

  it("shows the toast again when a retry fails again", async () => {
    vi.mocked(patchReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    enterAndSave();
    fireEvent.click(await screen.findByRole("button", { name: COPY.retry }));
    // Past the time Sonner takes to remove the toast Retry closed.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    expect(screen.getByText(failedText)).toBeDefined();
  });

  it("sends the month's failed value again from the field's mark", async () => {
    vi.mocked(patchReconciliation)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(savedAt);
    renderPage();
    enterAndSave();
    fireEvent.click(await screen.findByRole("button", { name: retryChecking }));
    expect(vi.mocked(patchReconciliation).mock.calls[1]).toEqual([
      month,
      { accountBalances: { a1: 5200 } },
      { keepalive: false },
    ]);
  });

  // Retried from the mark, so it is the page, not Sonner, that closes it.
  it("takes the toast away once the month saves", async () => {
    vi.mocked(patchReconciliation)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(savedAt);
    renderPage();
    enterAndSave();
    fireEvent.click(await screen.findByRole("button", { name: retryChecking }));
    await waitFor(() => {
      expect(screen.queryByText(failedText)).toBeNull();
    });
  });

  it("still names a month left behind", async () => {
    vi.mocked(patchReconciliation)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(savedAt);
    renderPage();
    await enterAndLeaveMonth();
    expect(await screen.findByText(failedText)).toBeDefined();
  });

  it("retries the month left behind", async () => {
    vi.mocked(patchReconciliation)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(savedAt);
    renderPage();
    await enterAndLeaveMonth();
    fireEvent.click(await screen.findByRole("button", { name: COPY.retry }));
    expect(vi.mocked(patchReconciliation).mock.calls[1]?.[0]).toBe(month);
  });
});

// Enters Checking and moves to the next month at once, which saves it.
async function enterAndLeaveMonth() {
  enterChecking("5200");
  await act(async () => {
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_MONTH_PICKER_VIEW_COPY.nextMonth,
      }),
    );
    await Promise.resolve();
  });
}
