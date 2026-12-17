import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  storedMonth,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { RECONCILE_PAST_MONTH_HINT_VIEW_COPY } from "@/components/reconcile/ReconcilePastMonthHintView.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  currentReconciliationMonth,
  shiftReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";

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

const pastMonth = shiftReconciliationMonth(currentReconciliationMonth(), -1);

beforeEach(() => {
  mockUseReconciliation.mockReturnValue({
    ...reconciliationState(false),
    cards: [{ id: "rewards", name: "Rewards Card" }],
    expenses: [
      {
        id: "electric",
        name: "Electric Bill",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 120,
      },
    ],
  });
  mockUseStoredReconciliation.mockImplementation((_uid, month: string) =>
    storedState(
      month === pastMonth
        ? makeReconciliation({
            cardBalances: { rewards: { statementBalance: 410 } },
            expenseAmounts: { electric: 133.25 },
            month: pastMonth,
          })
        : storedMonth,
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReconcilePage — past month", () => {
  it("hints last month's bill amount", () => {
    renderPage();
    expect(
      screen.getByText(
        RECONCILE_PAST_MONTH_HINT_VIEW_COPY.pastMonth("$133.25"),
      ),
    ).toBeDefined();
  });

  it("hints last month's statement balance", () => {
    renderPage();
    expect(
      screen.getByText(
        RECONCILE_PAST_MONTH_HINT_VIEW_COPY.pastMonth("$410.00"),
      ),
    ).toBeDefined();
  });

  it("waits for last month before showing the inputs", () => {
    mockUseStoredReconciliation.mockImplementation((_uid, month: string) =>
      month === pastMonth
        ? { data: undefined, error: undefined, isLoading: true }
        : storedState(storedMonth),
    );
    renderPage();
    expect(
      screen.queryByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric Bill"),
      ),
    ).toBeNull();
  });

  it("shows loading while last month loads", () => {
    mockUseStoredReconciliation.mockImplementation((_uid, month: string) =>
      month === pastMonth
        ? { data: undefined, error: undefined, isLoading: true }
        : storedState(storedMonth),
    );
    renderPage();
    expect(screen.getByText(RECONCILE_VIEW_COPY.loading)).toBeDefined();
  });
});
