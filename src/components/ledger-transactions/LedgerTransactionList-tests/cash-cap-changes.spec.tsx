import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import type { CashCapChange } from "@/lib/ledgers/cash-cap";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "-Na",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-03-05",
    amount: 100,
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

const change: CashCapChange = {
  day: "2026-03-05",
  kind: "changed",
  cashCap: 2000,
  previousCashCap: 250,
};
const changeLabel = LEDGER_TRANSACTION_LIST_COPY.cashCapChanged("$2,000.00");

function renderList(
  transactions: BudgetLedgerTransaction[],
  cashCapChanges?: CashCapChange[],
) {
  render(
    <LedgerTransactionListView
      cashCapChanges={cashCapChanges}
      ledgerName="Car Maintenance"
      transactions={transactions}
      isLoading={false}
      onAddExpense={() => undefined}
      onDeleteTransaction={() => undefined}
    />,
  );
}

afterEach(cleanup);

describe("LedgerTransactionListView — cash cap changes", () => {
  // Newest first, so the transactions a change governs sit above it (#870).
  it("shows a change below the transactions on its day", () => {
    renderList(
      [
        makeTransaction({
          id: "-Na",
          date: "2026-03-04",
          description: "Before",
        }),
        makeTransaction({ id: "-Nb", description: "Same day" }),
      ],
      [change],
    );
    const rowText = screen
      .getAllByRole("row")
      .filter((row) => row.closest("tbody") !== null)
      .filter((row) => row.querySelector('th[scope="rowgroup"]') === null)
      .map((row) => row.textContent);
    expect(rowText).toEqual([
      expect.stringContaining("Same day"),
      expect.stringContaining(changeLabel),
      expect.stringContaining("Before"),
    ]);
  });

  it("leaves the change row without actions", () => {
    renderList([makeTransaction()], [change]);
    const row = screen.getByText(changeLabel).closest("tr");
    expect(row?.querySelectorAll("button").length).toBe(0);
  });

  it("spans the change row across every column of the header", () => {
    renderList([makeTransaction()], [change]);
    expect(
      screen.getByText(changeLabel).closest("th")?.getAttribute("colspan"),
    ).toBe(String(screen.getAllByRole("columnheader").length));
  });

  it("never pages cap changes under the empty state", () => {
    renderList(
      [],
      ["2026-01-05", "2026-02-05", "2026-03-05", "2026-04-05"].map((day) => ({
        ...change,
        day,
      })),
    );
    expect(
      screen.queryByRole("button", {
        name: LEDGER_TRANSACTION_LIST_COPY.showEarlierMonthsButton,
      }),
    ).toBeNull();
  });

  it("keeps the empty state for a ledger without transactions", () => {
    renderList([], [change]);
    expect(screen.queryByText(changeLabel)).toBeNull();
  });
});
