import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  opened,
  openMonth,
  reconciliationState,
  refreshTo,
  rent,
  saveButton,
  savedElsewhere,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { RECONCILE_SAVED_ELSEWHERE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSavedElsewhereView.copy";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { dateTimeFormatter } from "@/lib/formatters";
import {
  getReconciliation,
  ReconciliationConflictError,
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
  mockUseReconciliation.mockReturnValue(reconciliationState(true));
  vi.mocked(getReconciliation).mockResolvedValue(opened);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function savedText({ savedAt }: Reconciliation) {
  return RECONCILE_SAVE_BAR_VIEW_COPY.saved(dateTimeFormatter.format(savedAt));
}

describe("ReconcilePage — a save that was stored but whose response was lost", () => {
  const stored = { ...savedElsewhere, accountBalances: { a1: 5500 } };

  /** Saves 5500 and loses the connection, so the page can't check either. */
  async function saveAndLoseConnection() {
    const queryClient = await openMonth();
    enterChecking("5500");
    vi.mocked(saveReconciliation).mockRejectedValue(new Error("offline"));
    vi.mocked(getReconciliation).mockRejectedValue(new Error("offline"));
    fireEvent.click(saveButton());
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.saveError);
    return queryClient;
  }

  it("counts as saved when the page then finds it", async () => {
    await openMonth();
    enterChecking("5500");
    vi.mocked(saveReconciliation).mockRejectedValue(new Error("timed out"));
    vi.mocked(getReconciliation).mockResolvedValue(stored);
    fireEvent.click(saveButton());
    await screen.findByText(savedText(stored));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("counts as saved when a later refresh finds it", async () => {
    await refreshTo(await saveAndLoseConnection(), stored);
    await screen.findByText(savedText(stored));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    ["changed again", "5700", "$5,700.00"],
    ["changed back", "5000", "$5,000.00"],
    ["cleared", "", COPY.blank],
  ])("asks about a value %s since", async (_name, value, shown) => {
    const queryClient = await saveAndLoseConnection();
    enterChecking(value);
    await refreshTo(queryClient, stored);
    await screen.findByText(COPY.headingUnconfirmed);
    expect(
      screen.getByText(COPY.valueChange("Checking", shown, "$5,500.00")),
    ).toBeDefined();
  });

  it("asks about a value changed back when another device saved too", async () => {
    const queryClient = await saveAndLoseConnection();
    enterChecking("5000");
    await refreshTo(queryClient, savedElsewhere);
    await screen.findByText(COPY.headingUnconfirmed);
    expect(checkingInput().value).toBe("5000");
  });

  it("counts as saved when saving it again is refused", async () => {
    await saveAndLoseConnection();
    vi.mocked(saveReconciliation).mockRejectedValue(
      new ReconciliationConflictError(),
    );
    vi.mocked(getReconciliation).mockResolvedValue(stored);
    fireEvent.click(saveButton());
    await screen.findByText(savedText(stored));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks when saving a changed value is then refused", async () => {
    await saveAndLoseConnection();
    enterChecking("5700");
    vi.mocked(saveReconciliation).mockRejectedValue(
      new ReconciliationConflictError(),
    );
    vi.mocked(getReconciliation).mockResolvedValue(stored);
    fireEvent.click(saveButton());
    expect(await screen.findByText(COPY.headingUnconfirmed)).toBeDefined();
  });

  it.each([
    ["is deleted", []],
    ["starts varying", [{ ...rent, isFixed: false }]],
  ])("doesn't ask when a fixed expense then %s", async (_name, expenses) => {
    const withExpenses = (list: unknown[]) => ({
      ...reconciliationState(true),
      expenses: list,
    });
    mockUseReconciliation.mockReturnValue(withExpenses([rent]));
    const queryClient = await saveAndLoseConnection();
    mockUseReconciliation.mockReturnValue(withExpenses(expenses));
    const saved = { ...stored, expenseAmounts: { rent: 1900 } };
    await refreshTo(queryClient, saved);
    expect(await screen.findByText(savedText(saved))).toBeDefined();
  });
});

describe("ReconcilePage — after a save refused with nothing edited", () => {
  it("drops the message at the next edit", async () => {
    vi.mocked(getReconciliation).mockResolvedValue({
      ...opened,
      result: undefined,
    });
    vi.mocked(saveReconciliation).mockRejectedValue(
      new ReconciliationConflictError(),
    );
    await openMonth();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    vi.mocked(getReconciliation).mockResolvedValue(savedElsewhere);
    fireEvent.click(saveButton());
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.saveConflict);
    enterChecking("6400");
    expect(
      screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.saveConflict),
    ).toBeNull();
  });
});
