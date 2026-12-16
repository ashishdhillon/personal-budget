import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkingInput,
  reconciliationState,
  renderPage,
  result,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_CARD_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileCardInputsView.copy";
import { RECONCILE_OUTCOME_VIEW_COPY } from "@/components/reconcile/ReconcileOutcomeView.copy";
import { RECONCILE_SAVE_BAR_VIEW_COPY } from "@/components/reconcile/ReconcileSaveBarView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  makeReconciliation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import type { ReconciliationInputs } from "@/lib/reconciliation/reconciliation-types";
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

beforeEach(() => {
  mockUseReconciliation.mockReturnValue(reconciliationState(false));
  vi.mocked(getReconciliation).mockResolvedValue(undefined);
  vi.mocked(saveReconciliation).mockResolvedValue(makeReconciliation());
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReconcilePage — saving a month", () => {
  it("saves the entries and result for the month", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(true));
    renderPage();
    fireEvent.change(await waitFor(checkingInput), {
      target: { value: "500" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    );
    await waitFor(() => {
      expect(vi.mocked(saveReconciliation).mock.calls).toEqual([
        [
          currentReconciliationMonth(),
          {
            accountBalances: { a1: 500 },
            alreadyInvestedThisMonth: 0,
            cardBalances: {},
            expenseAmounts: {},
            holdingBalances: {},
            result,
          },
          undefined,
        ],
      ]);
    });
  });

  it("saves the entered card balances", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      cards: [{ id: "rewards", name: "Rewards Card" }],
    });
    renderPage();
    await waitFor(checkingInput);
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_CARD_INPUTS_VIEW_COPY.statementBalanceAriaLabel(
          "Rewards Card",
        ),
      ),
      { target: { value: "310" } },
    );
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_CARD_INPUTS_VIEW_COPY.totalBalanceAriaLabel("Rewards Card"),
      ),
      { target: { value: "450" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    );
    await waitFor(() => {
      expect(
        vi.mocked(saveReconciliation).mock.lastCall?.[1].cardBalances,
      ).toEqual({ rewards: { statementBalance: 310, totalBalance: 450 } });
    });
  });

  it("drops an expense from the targets when resaving after it became NotSetAside", async () => {
    const state = reconciliationState(true);
    const expenses = [
      {
        id: "e1",
        name: "Gym",
        type: ReconciliationExpenseType.NotSetAside,
        typicalAmount: 90,
      },
    ];
    mockUseReconciliation.mockImplementation(
      (_uid: string, _month: string, entries: ReconciliationInputs) => ({
        ...state,
        expenses,
        outcome: calculateReconciliation({
          ...entries,
          accounts: state.accounts,
          cards: [],
          expenses,
          holdings: [],
          ledgers: [],
          posture: Posture.Balanced,
        }),
      }),
    );
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: { a1: 1800 },
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: { e1: 90 },
        holdingBalances: {},
      }),
    );
    renderPage();
    fireEvent.change(await waitFor(checkingInput), {
      target: { value: "500" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    );
    await waitFor(() => {
      expect(
        vi.mocked(saveReconciliation).mock.lastCall?.[1].result?.tierTargets
          .shortTerm,
      ).toBe(0);
    });
  });

  it("shows the saved result, noting today's settings would change it", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(true));
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: {},
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
        result: makeReconciliationResult({ recommendedInvestment: 320 }),
      }),
    );
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByText(RECONCILE_OUTCOME_VIEW_COPY.savedResultDiffers),
      ).toBeDefined();
    });
  });

  it("omits the incomplete note while a saved result is shown", async () => {
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: {},
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
      }),
    );
    renderPage();
    await waitFor(() =>
      screen.getByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    );
    expect(
      screen.queryByText(RECONCILE_SAVE_BAR_VIEW_COPY.incompleteNote),
    ).toBeNull();
  });

  it("offers to store a result for a month saved without one", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(true));
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: {},
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
        result: undefined,
      }),
    );
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByText(RECONCILE_SAVE_BAR_VIEW_COPY.resultNowAvailable),
      ).toBeDefined();
    });
  });

  it("waits for a refresh before offering to store a result", async () => {
    mockUseReconciliation.mockReturnValue({
      ...reconciliationState(true),
      isRefreshing: true,
    });
    vi.mocked(getReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: {},
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
        result: undefined,
      }),
    );
    renderPage();
    const save = await screen.findByRole<HTMLButtonElement>("button", {
      name: RECONCILE_SAVE_BAR_VIEW_COPY.save,
    });
    expect(save.disabled).toBe(true);
  });

  it("shows the month as saved once a save completes", async () => {
    mockUseReconciliation.mockReturnValue(reconciliationState(true));
    const savedAt = new Date("2026-12-08T15:00:00.000Z");
    vi.mocked(saveReconciliation).mockResolvedValue(
      makeReconciliation({
        accountBalances: { a1: 500 },
        alreadyInvestedThisMonth: 0,
        cardBalances: {},
        expenseAmounts: {},
        holdingBalances: {},
        month: currentReconciliationMonth(),
        result,
        savedAt,
      }),
    );
    renderPage();
    fireEvent.change(await waitFor(checkingInput), {
      target: { value: "500" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: RECONCILE_SAVE_BAR_VIEW_COPY.save }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole<HTMLButtonElement>("button", {
          name: RECONCILE_SAVE_BAR_VIEW_COPY.save,
        }).disabled,
      ).toBe(true);
    });
  });
});
