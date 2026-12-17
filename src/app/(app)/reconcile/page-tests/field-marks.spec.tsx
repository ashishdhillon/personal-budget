import { act, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  enterChecking,
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_FIELD_SAVE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFieldSaveView.copy";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  SAVE_DEBOUNCE_MS,
  SAVED_MARK_MS,
} from "@/lib/reconciliation/input-draft-store";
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

const storedAt = new Date("2026-12-12T09:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  mockUseStoredReconciliation.mockReturnValue(storedState(storedMonth));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

/** The mark beside Checking: the input's last description, after its currency. */
function checkingMarkElement(): HTMLElement | null {
  const ids = (checkingInput().getAttribute("aria-describedby") ?? "").split(
    " ",
  );
  return document.getElementById(ids[ids.length - 1] ?? "");
}

/** What the mark beside Checking says, read as the input's description. */
function checkingMark(): string {
  const mark = checkingMarkElement();
  return (
    mark?.querySelector("[aria-label]")?.getAttribute("aria-label") ??
    mark?.textContent ??
    ""
  );
}

// Enters Checking and leaves the field, which saves it at once.
async function enterAndSave() {
  enterChecking("5200");
  fireEvent.blur(checkingInput());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe("ReconcilePage — the mark beside each input", () => {
  it("shows a field waiting while typing hasn't paused", () => {
    renderPage();
    enterChecking("5200");
    expect(checkingMark()).toBe(COPY.pending);
  });

  it("keeps a field waiting when typed again before it is sent", () => {
    renderPage();
    enterChecking("5200");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    });
    enterChecking("5250");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS - 1);
    });
    expect(checkingMark()).toBe(COPY.pending);
  });

  it("shows a cleared field waiting too", () => {
    renderPage();
    enterChecking("");
    expect(checkingMark()).toBe(COPY.pending);
  });

  it("shows a field saving once typing pauses and its edit is sent", () => {
    vi.mocked(patchReconciliation).mockReturnValue(
      new Promise(() => undefined),
    );
    renderPage();
    enterChecking("5200");
    act(() => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS);
    });
    expect(checkingMark()).toBe(COPY.saving);
  });

  it("shows an edit typed during a save waiting behind it", () => {
    vi.mocked(patchReconciliation).mockReturnValue(
      new Promise(() => undefined),
    );
    renderPage();
    enterChecking("5200");
    fireEvent.blur(checkingInput());
    enterChecking("5250");
    expect(checkingMark()).toBe(COPY.pending);
  });

  it("shows a field saved once its edit is stored", async () => {
    vi.mocked(patchReconciliation).mockResolvedValue(storedAt);
    renderPage();
    await enterAndSave();
    expect(checkingMark()).toBe(COPY.saved);
  });

  it("clears the mark a moment after the stored inputs catch up", async () => {
    vi.mocked(patchReconciliation).mockResolvedValue(storedAt);
    const { rerender } = renderPage();
    await enterAndSave();
    mockUseStoredReconciliation.mockReturnValue(
      storedState(
        makeReconciliation({
          ...storedMonth,
          accountBalances: { a1: 5200 },
          updatedAt: storedAt,
        }),
      ),
    );
    rerender();
    act(() => {
      vi.advanceTimersByTime(SAVED_MARK_MS);
    });
    expect(checkingMark()).toBe("");
  });

  it("shows a field not saved when its edit is refused", async () => {
    vi.mocked(patchReconciliation).mockRejectedValue(new Error("offline"));
    renderPage();
    await enterAndSave();
    // Its only text: the retry button beside it is named by aria-label.
    expect(checkingMarkElement()?.textContent).toBe(COPY.failed);
  });
});
