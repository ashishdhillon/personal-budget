import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

afterEach(cleanup);

describe("LedgerTransactionListView — notes", () => {
  it("shows an expense's notes under its description", () => {
    render(
      <LedgerTransactionListView
        ledgerName="Travel"
        transactions={[
          {
            id: "tx-air",
            ledgerId: "ledger-1",
            type: BudgetLedgerTransactionType.Expense,
            date: "2026-03-09",
            createdAt: new Date("2026-03-09T12:00:00.000Z"),
            order: "V",
            amount: 400,
            description: "Airfare",
            notes: "Booking ref QX4T7B",
          },
        ]}
        isLoading={false}
        onAddExpense={vi.fn()}
        onDeleteTransaction={vi.fn()}
      />,
    );
    expect(screen.getByText("Booking ref QX4T7B")).toBeDefined();
  });
});
