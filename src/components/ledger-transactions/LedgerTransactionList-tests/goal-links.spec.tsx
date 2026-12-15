import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "../copy";
import { LedgerTransactionListView } from "../LedgerTransactionList";

afterEach(cleanup);

function makeExpense(
  id: string,
  description: string,
  goalId?: string,
): BudgetLedgerTransaction {
  return {
    id,
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Expense,
    date: new Date("2026-03-09T12:00:00.000Z"),
    amount: 400,
    description,
    ...(goalId !== undefined ? { goalId } : {}),
  };
}

function renderList() {
  render(
    <LedgerTransactionListView
      ledgerName="Travel"
      transactions={[
        makeExpense("tx-air", "Airfare", "vacation"),
        makeExpense("tx-sofa", "Sofa", "furniture"),
        makeExpense("tx-food", "Groceries"),
      ]}
      goalNames={{ vacation: "Vacation" }}
      isLoading={false}
      onAddExpense={vi.fn()}
      onDeleteTransaction={vi.fn()}
    />,
  );
}

function openDelete(description: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `${COPY.deleteButtonLabel}: ${description}`,
    }),
  );
}

describe("LedgerTransactionListView — goal purchases", () => {
  it("links an expense recorded for an open goal to that goal", () => {
    renderList();
    expect(
      screen
        .getByRole("link", { name: COPY.goalLinkLabel("Vacation") })
        .getAttribute("href"),
    ).toBe("/goals/vacation/purchase");
  });

  it("links only expenses whose goal is still open", () => {
    renderList();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("still marks an expense whose goal has closed", () => {
    renderList();
    expect(screen.getByText(COPY.closedGoalLabel)).toBeDefined();
  });

  it("names the goal when deleting one of its expenses", () => {
    renderList();
    openDelete("Airfare");
    expect(
      screen.getByText(COPY.deleteGoalPurchaseDescription("Vacation")),
    ).toBeDefined();
  });

  it("says the goal has closed when deleting an expense of a closed goal", () => {
    renderList();
    openDelete("Sofa");
    expect(
      screen.getByText(COPY.deleteClosedGoalPurchaseDescription),
    ).toBeDefined();
  });

  it("gives the usual warning when deleting an expense entered directly", () => {
    renderList();
    openDelete("Groceries");
    expect(screen.getByText(COPY.deleteConfirmDescription)).toBeDefined();
  });
});

describe("LedgerTransactionListView — before the goals have loaded", () => {
  function renderWithoutGoals() {
    render(
      <LedgerTransactionListView
        ledgerName="Travel"
        transactions={[makeExpense("tx-air", "Airfare", "vacation")]}
        isLoading={false}
        onAddExpense={vi.fn()}
        onDeleteTransaction={vi.fn()}
      />,
    );
  }

  it("marks a goal purchase without calling its goal closed", () => {
    renderWithoutGoals();
    expect(screen.getByText(COPY.goalPurchaseLabel)).toBeDefined();
  });

  it("gives the usual warning when deleting it", () => {
    renderWithoutGoals();
    openDelete("Airfare");
    expect(screen.getByText(COPY.deleteConfirmDescription)).toBeDefined();
  });
});
