import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

afterEach(cleanup);

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "-Na",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Expense,
    date: "2026-12-13",
    amount: 1500,
    description: "Transmission repair",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

function renderList(transactions: BudgetLedgerTransaction[]) {
  render(
    <LedgerTransactionListView
      ledgerName="Car"
      transactions={transactions}
      isLoading={false}
      onAddExpense={() => undefined}
      onDeleteTransaction={() => undefined}
    />,
  );
}

/** The cells of the `row`th transaction row, counted from 1. */
function cellsOf(row: number): HTMLTableCellElement[] {
  const transactionRows = screen
    .getAllByRole("row")
    .filter((tr) => tr.querySelector("td") !== null);
  return Array.from(transactionRows[row - 1]?.querySelectorAll("td") ?? []);
}

describe("LedgerTransactionListView — narrow rows", () => {
  it("shows an expense amount with a true minus sign", () => {
    renderList([makeTransaction()]);
    expect(cellsOf(1)[3]?.textContent).toBe("−$1,500.00");
  });

  it("shows a negative running balance with a true minus sign", () => {
    renderList([makeTransaction()]);
    expect(cellsOf(1)[4]?.textContent).toBe("−$1,500.00");
  });

  it.each([
    ["date", 0],
    ["type", 1],
    ["amount", 3],
    ["balance", 4],
  ])("keeps the %s on one line", (_name, column) => {
    renderList([makeTransaction()]);
    expect(cellsOf(1)[column]?.className).toContain("whitespace-nowrap");
  });

  it("lets the description wrap", () => {
    renderList([makeTransaction()]);
    expect(cellsOf(1)[2]?.className).not.toContain("whitespace-nowrap");
  });
});
