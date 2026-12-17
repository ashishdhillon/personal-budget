import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_CARD_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileCardInputsView.copy";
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
const card = { id: "rewards", name: "Rewards Card" };

beforeEach(() => {
  vi.useFakeTimers();
  mockUseReconciliation.mockReturnValue({
    ...reconciliationState(false),
    cards: [card],
  });
  mockUseStoredReconciliation.mockReturnValue(
    storedState({
      ...storedMonth,
      cardBalances: { rewards: { statementBalance: 300, totalBalance: 520 } },
    }),
  );
  vi.mocked(patchReconciliation).mockResolvedValue(
    new Date("2026-12-12T09:00:00.000Z"),
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

function enterStatementBalance(value: string) {
  fireEvent.change(
    screen.getByLabelText(
      RECONCILE_CARD_INPUTS_VIEW_COPY.statementBalanceAriaLabel(card.name),
    ),
    { target: { value } },
  );
  act(() => {
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS);
  });
}

describe("ReconcilePage — saving card balances", () => {
  it("saves only the balance that changed", () => {
    renderPage();
    enterStatementBalance("410");
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      month,
      { cardBalances: { rewards: { statementBalance: 410 } } },
      { keepalive: false },
    );
  });

  it("clears only the balance that was emptied", () => {
    renderPage();
    enterStatementBalance("");
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      month,
      { cardBalances: { rewards: { statementBalance: null } } },
      { keepalive: false },
    );
  });
});
