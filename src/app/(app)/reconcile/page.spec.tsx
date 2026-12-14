import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

import ReconcilePage from "./page";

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

afterEach(cleanup);

mockUseReconciliation.mockReturnValue({
  accounts: [
    { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
  ],
  error: undefined,
  expenses: [],
  holdings: [],
  isLoading: false,
  outcome: {
    completeness: {
      isComplete: false,
      missingAccountIds: ["a1"],
      missingExpenseIds: [],
    },
    holdingsNeeded: false,
    missingHoldingIds: [],
    result: undefined,
  },
  posture: Posture.Balanced,
});

function lastEntries(): unknown {
  return mockUseReconciliation.mock.lastCall?.[2];
}

describe("ReconcilePage", () => {
  it("clears the entered values when the month changes", () => {
    render(<ReconcilePage />);
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
      ),
      { target: { value: "500" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: RECONCILE_VIEW_COPY.nextMonth }),
    );
    expect(lastEntries()).toEqual({
      accountBalances: {},
      alreadyInvestedThisMonth: 0,
      expenseAmounts: {},
      holdingBalances: {},
    });
  });
});
