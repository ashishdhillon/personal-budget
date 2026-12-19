import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { ExpenseDetailView } from "@/components/expenses/ExpenseDetailView";
import type { ExpenseDetailViewProps } from "@/components/expenses/ExpenseDetailView/ExpenseDetailView";
import { EXPENSE_DETAIL_VIEW_COPY as COPY } from "@/components/expenses/ExpenseDetailView/ExpenseDetailView.copy";
import { EXPENSE_HISTORY_SECTION_COPY } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection.copy";
import { EXPENSE_SUMMARY_COPY } from "@/components/expenses/ExpenseSummary/ExpenseSummary.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

const gym = {
  cardId: "rewards",
  id: "gym",
  name: "Gym",
  type: ReconciliationExpenseType.NotSetAside,
  typicalAmount: 40,
};

function renderView(overrides: Partial<ExpenseDetailViewProps> = {}) {
  render(
    <ExpenseDetailView
      cards={[{ id: "rewards", name: "Rewards Card" }]}
      expense={gym}
      history={undefined}
      {...overrides}
    />,
  );
}

const notFound = () =>
  screen.queryByRole("heading", { name: COPY.notFoundTitle });

describe("ExpenseDetailView — an expense", () => {
  it("is titled with the expense's name", () => {
    renderView();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Gym");
  });

  it("shows what the list row shows", () => {
    renderView();
    expect(
      screen.getByText(
        EXPENSE_SUMMARY_COPY.detail(
          EXPENSE_SUMMARY_COPY.chargedTo("Rewards Card"),
          "$40.00",
        ),
      ),
    ).toBeDefined();
  });

  it("links back to the expenses", () => {
    renderView();
    expect(
      screen
        .getByRole("link", {
          name: PAGE_BREADCRUMB_COPY.backLabel(COPY.breadcrumbParent),
        })
        .getAttribute("href"),
    ).toBe("/expenses");
  });

  it("ends the breadcrumb with the expense's name", () => {
    renderView();
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${COPY.breadcrumbParent} / Gym`,
    );
  });

  it("shows the history", () => {
    renderView({
      history: {
        months: [{ amount: 41.5, estimated: false, month: "2026-11" }],
      },
    });
    expect(screen.getByRole("listitem").textContent).toBe(
      "November 2026$41.50",
    );
  });

  it("says why an expense charged to a card has no history", () => {
    renderView({
      history: { months: [{ estimated: false, month: "2026-11" }] },
    });
    expect(
      screen.getByText(EXPENSE_HISTORY_SECTION_COPY.chargedToCard),
    ).toBeDefined();
  });

  it("shows that the history failed to load", () => {
    renderView({ hasHistoryError: true });
    expect(screen.getByRole("alert").textContent).toBe(
      EXPENSE_HISTORY_SECTION_COPY.loadError,
    );
  });
});

describe("ExpenseDetailView — no expense", () => {
  it.each([
    ["none has the ID", {}],
    ["the expenses load", { isLoading: true }],
    ["the expenses failed to load", { hasError: true }],
  ])("keeps the breadcrumb while %s", (_state, props) => {
    renderView({ expense: undefined, ...props });
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(`${PAGE_BREADCRUMB_COPY.dashboard} / ${COPY.breadcrumbParent}`);
  });

  it("says the expense was not found once the expenses loaded", () => {
    renderView({ expense: undefined });
    expect(notFound()).not.toBeNull();
  });

  it("only says it is loading while the expenses load", () => {
    renderView({ expense: undefined, isLoading: true });
    expect([
      screen.queryByText(COPY.loading) !== null,
      notFound() !== null,
    ]).toEqual([true, false]);
  });

  it("only shows the error when the expenses failed to load", () => {
    renderView({ expense: undefined, hasError: true });
    expect([
      screen.getByRole("alert").textContent,
      notFound() !== null,
    ]).toEqual([COPY.loadError, false]);
  });
});
