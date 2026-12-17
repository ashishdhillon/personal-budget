import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "@/components/ledger-transactions/copy";
import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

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
    date: "2026-03-09",
    createdAt: new Date("2026-03-09T12:00:00.000Z"),
    order: "V",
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
  it("links an expense recorded for a goal to that goal", () => {
    renderList();
    expect(
      screen
        .getByRole("link", { name: COPY.goalLinkLabel("Vacation") })
        .getAttribute("href"),
    ).toBe("/goals/vacation/purchase");
  });

  it("links only expenses whose goal is still there", () => {
    renderList();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("still marks an expense whose goal was deleted", () => {
    renderList();
    expect(screen.getByText(COPY.deletedGoalLabel)).toBeDefined();
  });

  it("names the goal when deleting one of its expenses", () => {
    renderList();
    openDelete("Airfare");
    expect(
      screen.getByText(COPY.deleteGoalPurchaseDescription("Vacation")),
    ).toBeDefined();
  });

  it("says the goal was deleted when deleting an expense of a deleted goal", () => {
    renderList();
    openDelete("Sofa");
    expect(
      screen.getByText(COPY.deleteDeletedGoalPurchaseDescription),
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

  it("marks a goal purchase without calling its goal deleted", () => {
    renderWithoutGoals();
    expect(screen.getByText(COPY.goalPurchaseLabel)).toBeDefined();
  });

  it("gives the usual warning when deleting it", () => {
    renderWithoutGoals();
    openDelete("Airfare");
    expect(screen.getByText(COPY.deleteConfirmDescription)).toBeDefined();
  });
});

describe("LedgerTransactionListView — a moved goal's funding transfer", () => {
  function renderTransfer() {
    render(
      <LedgerTransactionListView
        ledgerName="Travel"
        transactions={[
          {
            ...makeExpense("tx-out", "Funding moved out", "bike-old"),
            transferId: "bike-old",
          },
        ]}
        goalNames={{}}
        isLoading={false}
        onAddExpense={vi.fn()}
        onDeleteTransaction={vi.fn()}
        onEditTransaction={vi.fn()}
      />,
    );
  }

  it("marks it as goal funding moved between ledgers", () => {
    renderTransfer();
    expect(screen.getByText(COPY.goalTransferLabel)).toBeDefined();
  });

  it("doesn't call it a deleted goal's purchase", () => {
    renderTransfer();
    expect(screen.queryByText(COPY.deletedGoalLabel)).toBeNull();
  });

  it("can't be edited or deleted on its own", () => {
    renderTransfer();
    expect(
      screen.queryAllByRole("button", { name: /Funding moved out/ }),
    ).toEqual([]);
  });
});

describe("LedgerTransactionListView — a completed goal's purchase", () => {
  function renderCompleted(onDeleteTransaction = vi.fn()) {
    render(
      <LedgerTransactionListView
        ledgerName="Travel"
        transactions={[makeExpense("tx-air", "Airfare", "vacation")]}
        goalNames={{ vacation: "Vacation" }}
        closedGoalKinds={{ vacation: "multi" }}
        isLoading={false}
        onAddExpense={vi.fn()}
        onDeleteTransaction={onDeleteTransaction}
      />,
    );
    return onDeleteTransaction;
  }

  it("asks what becomes of the goal", () => {
    renderCompleted();
    openDelete("Airfare");
    expect(
      screen.getByText(
        COPY.deleteClosedMultiGoalPurchaseDescription("Vacation"),
      ),
    ).toBeDefined();
  });

  it("deletes the expense with the choice made", () => {
    const onDeleteTransaction = renderCompleted();
    openDelete("Airfare");
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteReopenGoalButton }),
    );
    expect(onDeleteTransaction).toHaveBeenCalledExactlyOnceWith(
      "tx-air",
      "reopen",
    );
  });
});
