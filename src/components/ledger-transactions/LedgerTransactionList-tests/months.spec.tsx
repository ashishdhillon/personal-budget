import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import {
  LEDGER_HISTORY_MONTHS_PER_PAGE,
  LedgerTransactionListView,
} from "@/components/ledger-transactions/LedgerTransactionList";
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
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-01-15",
    amount: 100,
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

/** One transaction in each of the first `count` months of 2026. */
function monthlyTransactions(count: number) {
  return Array.from({ length: count }, (_, index) =>
    makeTransaction({
      id: `-N${String(index)}`,
      date: `2026-${String(index + 1).padStart(2, "0")}-15`,
      description: `Month ${String(index + 1)}`,
    }),
  );
}

function renderList(
  transactions: BudgetLedgerTransaction[],
  isLoading = false,
) {
  render(
    <LedgerTransactionListView
      ledgerName="Car"
      transactions={transactions}
      isLoading={isLoading}
      onAddExpense={() => undefined}
      onDeleteTransaction={() => undefined}
    />,
  );
}

function monthHeaders() {
  return Array.from(
    document.querySelectorAll('th[scope="rowgroup"]'),
    (header) => header.textContent,
  );
}

const showEarlier = () =>
  screen.queryByRole("button", {
    name: LEDGER_TRANSACTION_LIST_COPY.showEarlierMonthsButton,
  });

describe("LedgerTransactionListView — months", () => {
  it("heads each month, newest first", () => {
    renderList(monthlyTransactions(2));
    expect(monthHeaders()).toEqual(["February 2026", "January 2026"]);
  });

  it("shows only the most recent months at first", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE + 2));
    expect(monthHeaders()[0]).toBe("May 2026");
  });

  it("shows one page of months at first", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE + 2));
    expect(monthHeaders()).toHaveLength(LEDGER_HISTORY_MONTHS_PER_PAGE);
  });

  it("shows the ledger's total on the newest row", () => {
    renderList(monthlyTransactions(2));
    const newestRow = document.querySelector("tbody tr td")?.closest("tr");
    expect(newestRow?.querySelectorAll("td")[4]?.textContent).toBe("$200.00");
  });

  it("shows earlier months on request", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE + 2));
    const button = showEarlier();
    if (button === null) throw new Error("Expected a show earlier button");
    fireEvent.click(button);
    expect(monthHeaders()).toHaveLength(LEDGER_HISTORY_MONTHS_PER_PAGE + 2);
  });

  it("drops the button once every month shows", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE + 2));
    const button = showEarlier();
    if (button === null) throw new Error("Expected a show earlier button");
    fireEvent.click(button);
    expect(showEarlier()).toBeNull();
  });

  it("has no button when every month already shows", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE));
    expect(showEarlier()).toBeNull();
  });

  it("has no button while loading", () => {
    renderList(monthlyTransactions(LEDGER_HISTORY_MONTHS_PER_PAGE + 2), true);
    expect(showEarlier()).toBeNull();
  });
});
