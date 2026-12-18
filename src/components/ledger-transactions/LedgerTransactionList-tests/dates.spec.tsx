import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "-Na",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-12-03",
    amount: 100,
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

function renderList(transactions: BudgetLedgerTransaction[]) {
  render(
    <LedgerTransactionListView
      ledgerName="Groceries"
      transactions={transactions}
      isLoading={false}
      onAddExpense={() => undefined}
      onDeleteTransaction={() => undefined}
    />,
  );
}

describe("LedgerTransactionListView — dates in a timezone behind UTC", () => {
  let originalTZ: string | undefined;

  beforeEach(() => {
    originalTZ = process.env["TZ"];
    process.env["TZ"] = "America/Los_Angeles";
  });

  afterEach(() => {
    cleanup();
    if (originalTZ === undefined) delete process.env["TZ"];
    else process.env["TZ"] = originalTZ;
  });

  it("shows a deposit on the day it was dated", () => {
    renderList([makeTransaction()]);
    expect(screen.getByText("Dec 3, 2026")).toBeDefined();
  });

  it("shows an expense on the day it was dated", () => {
    renderList([
      makeTransaction({ type: BudgetLedgerTransactionType.Expense }),
    ]);
    expect(screen.getByText("Dec 3, 2026")).toBeDefined();
  });

  it("lists same-day transactions newest entry first", () => {
    renderList([
      makeTransaction({
        id: "-Na",
        description: "Paycheck",
        order: "l",
      }),
      makeTransaction({
        id: "-Nb",
        type: BudgetLedgerTransactionType.Expense,
        description: "Groceries",
        order: "V",
      }),
    ]);
    const descriptions = screen
      .getAllByRole("row")
      .filter((row) => row.querySelector("td") !== null)
      .map((row) => row.querySelectorAll("td")[2]?.textContent);
    expect(descriptions).toEqual(["Paycheck", "Groceries"]);
  });
});
