import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ExpensesPage from "@/app/(app)/expenses/page";
import { EXPENSE_CARD_FIELD_COPY } from "@/components/expenses/ExpenseCardField.copy";
import { EXPENSES_VIEW_COPY } from "@/components/expenses/ExpensesView/ExpensesView.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import { CREATE_EXPENSE_DIALOG_COPY } from "@/components/reconcile/CreateExpenseDialog.copy";
import { DELETE_EXPENSE_DIALOG_COPY } from "@/components/reconcile/DeleteExpenseDialog.copy";
import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const mocks = vi.hoisted(() => ({
  cardsArgs: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
  useReconciliationExpenses: vi.fn(),
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-credit-cards", () => ({
  useCreditCards: (...args: unknown[]) => {
    mocks.cardsArgs(...args);
    return {
      creditCards: [{ id: "rewards", name: "Rewards Card" }],
      error: undefined,
      isLoading: false,
      loadedCards: [{ id: "rewards", name: "Rewards Card" }],
    };
  },
}));

vi.mock("@/hooks/use-reconciliation-expenses", () => ({
  useReconciliationExpenses: mocks.useReconciliationExpenses,
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: mocks.create,
  deleteReconciliationExpense: mocks.remove,
  updateReconciliationExpense: mocks.update,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.useReconciliationExpenses.mockReturnValue({
    error: undefined,
    isLoading: false,
    reconciliationExpenses: [
      {
        id: "e1",
        name: "Credit card",
        type: ReconciliationExpenseType.RunningBalance,
        typicalAmount: 850,
      },
    ],
  });
});

afterEach(cleanup);

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function openAndConfirmDelete() {
  clickButton(EXPENSES_VIEW_COPY.deleteAriaLabel("Credit card"));
  clickButton(DELETE_EXPENSE_DIALOG_COPY.confirmButton);
}

describe("ExpensesPage", () => {
  it("shows the load error when the expenses read fails", () => {
    mocks.useReconciliationExpenses.mockReturnValue({
      error: new Error("permission denied"),
      isLoading: false,
      reconciliationExpenses: [],
    });
    render(<ExpensesPage />);
    expect(screen.getByRole("alert").textContent).toBe(
      EXPENSES_VIEW_COPY.loadError,
    );
  });

  it("shows the loading message while the expenses load", () => {
    mocks.useReconciliationExpenses.mockReturnValue({
      error: undefined,
      isLoading: true,
      reconciliationExpenses: [],
    });
    render(<ExpensesPage />);
    expect(screen.getByText(EXPENSES_VIEW_COPY.loading)).toBeDefined();
  });

  it("shows an expense charged to a deleted card as Short-term", () => {
    mocks.useReconciliationExpenses.mockReturnValue({
      error: undefined,
      isLoading: false,
      reconciliationExpenses: [
        {
          cardId: "gone",
          id: "gym",
          name: "Gym",
          type: ReconciliationExpenseType.NotSetAside,
          typicalAmount: 40,
        },
      ],
    });
    render(<ExpensesPage />);
    expect(screen.getByRole("listitem").textContent).toContain(
      EXPENSE_TYPE_COPY.labels[ReconciliationExpenseType.StatementBalance],
    );
  });

  it("checks the cards against the expenses", () => {
    render(<ExpensesPage />);
    expect(mocks.cardsArgs).toHaveBeenLastCalledWith("uid-1", [
      expect.objectContaining({ id: "e1" }),
    ]);
  });

  it("creates the entered expense for the signed-in user", async () => {
    render(<ExpensesPage />);
    clickButton(EXPENSES_VIEW_COPY.addExpenseButton);
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Internet" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "70" } },
    );
    fireEvent.change(screen.getByLabelText(EXPENSE_CARD_FIELD_COPY.label), {
      target: { value: "rewards" },
    });
    clickButton(CREATE_EXPENSE_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledExactlyOnceWith("uid-1", {
        cardId: "rewards",
        isFixed: true,
        name: "Internet",
        type: ReconciliationExpenseType.NotSetAside,
        typicalAmount: 70,
      });
    });
  });

  it("saves an edit to the chosen expense", async () => {
    render(<ExpensesPage />);
    clickButton(EXPENSES_VIEW_COPY.editAriaLabel("Credit card"));
    fireEvent.change(
      screen.getByLabelText(EDIT_EXPENSE_DIALOG_COPY.amountLabelVaries),
      { target: { value: "900" } },
    );
    clickButton(EDIT_EXPENSE_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledExactlyOnceWith("uid-1", "e1", {
        cardId: undefined,
        isFixed: false,
        name: "Credit card",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 900,
      });
    });
  });

  it("deletes the chosen expense once confirmed", async () => {
    render(<ExpensesPage />);
    openAndConfirmDelete();
    await waitFor(() => {
      expect(mocks.remove).toHaveBeenCalledExactlyOnceWith("uid-1", "e1");
    });
  });

  it("shows an error in the dialog when the delete fails", async () => {
    mocks.remove.mockRejectedValue(new Error("network"));
    render(<ExpensesPage />);
    openAndConfirmDelete();
    expect((await screen.findByRole("alert")).textContent).toBe(
      DELETE_EXPENSE_DIALOG_COPY.deleteError,
    );
  });
});
