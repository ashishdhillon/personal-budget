import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ExpensesViewProps } from "@/components/expenses/ExpensesView";
import { ExpensesView } from "@/components/expenses/ExpensesView";
import { EXPENSES_VIEW_COPY } from "@/components/expenses/ExpensesView.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "e1",
    name: "Credit card",
    type: ReconciliationExpenseType.RunningBalance,
    typicalAmount: 850,
    ...overrides,
  };
}

function renderView(overrides: Partial<ExpensesViewProps> = {}) {
  render(
    <ExpensesView
      cards={[]}
      expenses={[]}
      onAddExpense={vi.fn()}
      onDeleteExpense={vi.fn()}
      onEditExpense={vi.fn()}
      {...overrides}
    />,
  );
}

describe("ExpensesView — list", () => {
  it("shows each expense's name", () => {
    renderView({
      expenses: [makeExpense(), makeExpense({ id: "e2", name: "Electric" })],
    });
    const names = screen
      .getAllByRole("listitem")
      .map((item) => item.querySelector("span")?.textContent);
    expect(names).toEqual(["Credit card", "Electric"]);
  });

  it.each([
    ReconciliationExpenseType.NotSetAside,
    ReconciliationExpenseType.RunningBalance,
    ReconciliationExpenseType.StatementBalance,
  ])("shows the type and typical amount of a %s expense", (type) => {
    renderView({ expenses: [makeExpense({ type, typicalAmount: 1234.5 })] });
    expect(
      screen.getByText(
        EXPENSES_VIEW_COPY.expenseDetail(
          EXPENSE_TYPE_COPY.labels[type],
          "$1,234.50",
        ),
      ),
    ).toBeDefined();
  });
});

describe("ExpensesView — credit cards", () => {
  it.each([
    ["names the card", "rewards", EXPENSES_VIEW_COPY.chargedTo("Rewards Card")],
    ["covers a missing card", "gone", EXPENSES_VIEW_COPY.chargedToUnknownCard],
  ])("%s an expense is charged to", (_name, cardId, label) => {
    renderView({
      cards: [{ id: "rewards", name: "Rewards Card" }],
      expenses: [
        makeExpense({
          cardId,
          type: ReconciliationExpenseType.NotSetAside,
          typicalAmount: 15,
        }),
      ],
    });
    expect(
      screen.getByText(EXPENSES_VIEW_COPY.expenseDetail(label, "$15.00")),
    ).toBeDefined();
  });

  it.each([
    ["shows", ReconciliationExpenseType.RunningBalance, undefined, 1],
    ["shows", ReconciliationExpenseType.NotSetAside, undefined, 1],
    ["hides", ReconciliationExpenseType.NotSetAside, "rewards", 0],
    ["hides", ReconciliationExpenseType.StatementBalance, undefined, 0],
  ])(
    "%s the older-setting note for a %s expense with card %s",
    (_name, type, cardId, count) => {
      renderView({ expenses: [makeExpense({ cardId, type })] });
      expect(
        screen.queryAllByText(EXPENSES_VIEW_COPY.replacedTypeNote),
      ).toHaveLength(count);
    },
  );
});

describe("ExpensesView — states", () => {
  it("shows the empty state when there are no expenses", () => {
    renderView();
    expect(screen.getByText(EXPENSES_VIEW_COPY.emptyState)).toBeDefined();
  });

  it("shows the loading message while loading", () => {
    renderView({ isLoading: true });
    expect(screen.getByText(EXPENSES_VIEW_COPY.loading)).toBeDefined();
  });

  it("does not show the empty state while loading", () => {
    renderView({ isLoading: true });
    expect(screen.queryByText(EXPENSES_VIEW_COPY.emptyState)).toBeNull();
  });

  it("shows an error when the read failed", () => {
    renderView({ hasError: true });
    expect(screen.getByRole("alert").textContent).toBe(
      EXPENSES_VIEW_COPY.loadError,
    );
  });

  it("does not show the empty state when the read failed", () => {
    renderView({ hasError: true });
    expect(screen.queryByText(EXPENSES_VIEW_COPY.emptyState)).toBeNull();
  });
});

describe("ExpensesView — actions", () => {
  it("calls onAddExpense from the add button", () => {
    const onAddExpense = vi.fn();
    renderView({ onAddExpense });
    fireEvent.click(
      screen.getByRole("button", { name: EXPENSES_VIEW_COPY.addExpenseButton }),
    );
    expect(onAddExpense).toHaveBeenCalledOnce();
  });

  it("calls onEditExpense with the row's expense", () => {
    const onEditExpense = vi.fn();
    const electric = makeExpense({ id: "e2", name: "Electric" });
    renderView({ expenses: [makeExpense(), electric], onEditExpense });
    fireEvent.click(
      screen.getByRole("button", {
        name: EXPENSES_VIEW_COPY.editAriaLabel("Electric"),
      }),
    );
    expect(onEditExpense).toHaveBeenCalledExactlyOnceWith(electric);
  });

  it("calls onDeleteExpense with the row's expense", () => {
    const onDeleteExpense = vi.fn();
    const electric = makeExpense({ id: "e2", name: "Electric" });
    renderView({ expenses: [makeExpense(), electric], onDeleteExpense });
    fireEvent.click(
      screen.getByRole("button", {
        name: EXPENSES_VIEW_COPY.deleteAriaLabel("Electric"),
      }),
    );
    expect(onDeleteExpense).toHaveBeenCalledExactlyOnceWith(electric);
  });
});
