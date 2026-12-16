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

function choose(name: string) {
  return screen.findByRole("button", { name });
}

describe("ReconcilePage — a month saved elsewhere with nothing edited here", () => {
  it("shows the newer values", async () => {
    await refreshTo(await openMonth(), savedElsewhere);
    await waitFor(() => {
      expect(checkingInput().value).toBe("6200");
    });
  });

  it("has nothing to save", async () => {
    await refreshTo(await openMonth(), savedElsewhere);
    await waitFor(() => {
      expect(checkingInput().value).toBe("6200");
    });
    expect(saveButton().disabled).toBe(true);
  });
});

describe("ReconcilePage — a month saved elsewhere after an edit here", () => {
  async function editThenRefresh() {
    const queryClient = await openMonth();
    enterChecking("5500");
    await refreshTo(queryClient, savedElsewhere);
  }

  it("keeps the edit while asking", async () => {
    await editThenRefresh();
    await screen.findByText(COPY.heading);
    expect(checkingInput().value).toBe("5500");
  });

  it("can't be edited before choosing", async () => {
    await editThenRefresh();
    await screen.findByText(COPY.heading);
    expect(checkingInput().closest("fieldset")?.disabled).toBe(true);
  });

  it("can't be saved before choosing", async () => {
    await editThenRefresh();
    await screen.findByText(COPY.heading);
    expect(saveButton().disabled).toBe(true);
  });

  it("shows what was changed here and what was saved", async () => {
    await editThenRefresh();
    await screen.findByText(COPY.heading);
    expect(
      screen.getByText(COPY.valueChange("Checking", "$5,500.00", "$6,200.00")),
    ).toBeDefined();
  });

  it("shows the saved values when chosen", async () => {
    await editThenRefresh();
    fireEvent.click(await choose(COPY.actionUseSaved));
    expect(checkingInput().value).toBe("6200");
  });

  it("saves the edit over the newer copy when chosen", async () => {
    vi.mocked(saveReconciliation).mockResolvedValue(savedElsewhere);
    await editThenRefresh();
    fireEvent.click(await choose(COPY.actionKeepEdits));
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(saveReconciliation).toHaveBeenCalledWith(
        opened.month,
        expect.objectContaining({ accountBalances: { a1: 5500 } }),
        savedElsewhere.savedAt,
      );
    });
  });

  it("doesn't ask when both have the same values", async () => {
    const queryClient = await openMonth();
    enterChecking("6200");
    await refreshTo(queryClient, savedElsewhere);
    await waitFor(() => {
      expect(
        screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges),
      ).toBeNull();
    });
    expect(screen.queryByText(COPY.heading)).toBeNull();
  });

  it("doesn't ask when only a fixed expense's saved amount is new", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      expenses: [rent],
    });
    vi.mocked(getReconciliation).mockResolvedValue(undefined);
    const queryClient = await openMonth();
    enterChecking("6200");
    await refreshTo(queryClient, {
      ...savedElsewhere,
      expenseAmounts: { rent: 1900 },
    });
    await waitFor(() => {
      expect(
        screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges),
      ).toBeNull();
    });
    expect(screen.queryByText(COPY.heading)).toBeNull();
  });

  it("doesn't ask when the edit is already in the newer copy", async () => {
    const queryClient = await openMonth();
    enterChecking("6200");
    await refreshTo(queryClient, {
      ...savedElsewhere,
      alreadyInvestedThisMonth: 400,
    });
    expect(await screen.findByDisplayValue("400")).toBeDefined();
  });

  it("can be edited again after choosing", async () => {
    await editThenRefresh();
    fireEvent.click(await choose(COPY.actionKeepEdits));
    expect(checkingInput().closest("fieldset")?.disabled).toBe(false);
  });
});

describe("ReconcilePage — saving before the page has seen a newer copy", () => {
  beforeEach(() => {
    vi.mocked(saveReconciliation).mockImplementation(() => {
      vi.mocked(getReconciliation).mockResolvedValue(savedElsewhere);
      return Promise.reject(new ReconciliationConflictError());
    });
  });

  it("names the copy the values were edited from", async () => {
    await openMonth();
    enterChecking("5500");
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(vi.mocked(saveReconciliation).mock.lastCall?.[2]).toEqual(
        opened.savedAt,
      );
    });
  });

  it("asks which values to keep when the save is refused", async () => {
    await openMonth();
    enterChecking("5500");
    fireEvent.click(saveButton());
    expect(await screen.findByText(COPY.heading)).toBeDefined();
  });

  it("says nothing was saved when nothing had been edited", async () => {
    vi.mocked(getReconciliation).mockResolvedValue({
      ...opened,
      result: undefined,
    });
    await openMonth();
    await waitFor(() => {
      expect(saveButton().disabled).toBe(false);
    });
    fireEvent.click(saveButton());
    await waitFor(() => {
      expect(checkingInput().value).toBe("6200");
    });
    expect(
      screen.getByText(RECONCILE_SAVE_BAR_VIEW_COPY.saveConflict),
    ).toBeDefined();
  });
});

describe("ReconcilePage — an edit made during a save", () => {
  it("isn't mistaken for a month saved elsewhere", async () => {
    let finishSave: (saved: Reconciliation) => void = () => undefined;
    vi.mocked(saveReconciliation).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSave = resolve;
        }),
    );
    await openMonth();
    enterChecking("5500");
    fireEvent.click(saveButton());
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.saving);
    enterChecking("5700");
    finishSave({ ...savedElsewhere, accountBalances: { a1: 5500 } });
    await screen.findByText(RECONCILE_SAVE_BAR_VIEW_COPY.unsavedChanges);
    expect(screen.queryByText(COPY.heading)).toBeNull();
  });
});
