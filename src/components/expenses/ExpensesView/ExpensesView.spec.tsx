import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { EXPENSE_SUMMARY_COPY } from "@/components/expenses/ExpenseSummary/ExpenseSummary.copy";
import type { ExpensesViewProps } from "@/components/expenses/ExpensesView";
import { ExpensesView } from "@/components/expenses/ExpensesView";
import { EXPENSES_VIEW_COPY } from "@/components/expenses/ExpensesView/ExpensesView.copy";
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
  it("has a breadcrumb back to the dashboard", () => {
    renderView();
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${EXPENSES_VIEW_COPY.breadcrumb}`,
    );
  });

  it("shows each expense's name", () => {
    renderView({
      expenses: [makeExpense(), makeExpense({ id: "e2", name: "Electric" })],
    });
    const names = screen
      .getAllByRole("listitem")
      .map((item) => item.querySelector("a")?.textContent);
    expect(names).toEqual(["Credit card", "Electric"]);
  });

  it("shows each expense's summary", () => {
    renderView({
      cards: [{ id: "rewards", name: "Rewards Card" }],
      expenses: [makeExpense({ cardId: "rewards", typicalAmount: 15 })],
    });
    expect(
      screen.getByText(
        EXPENSE_SUMMARY_COPY.detail(
          EXPENSE_SUMMARY_COPY.chargedTo("Rewards Card"),
          "$15.00",
        ),
      ),
    ).toBeDefined();
  });

  it("links each expense to its detail page", () => {
    renderView({ expenses: [makeExpense({ id: "e2", name: "Electric" })] });
    expect(
      screen.getByRole("link", { name: "Electric" }).getAttribute("href"),
    ).toBe("/expenses/e2");
  });
});

describe("ExpensesView — older settings", () => {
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
