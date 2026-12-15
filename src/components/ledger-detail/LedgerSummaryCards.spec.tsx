import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { Ledger } from "@/lib/types";

import { LEDGER_DETAIL_COPY } from "./copy";
import { LedgerSummaryCards } from "./LedgerSummaryCards";

afterEach(cleanup);

const ledger: Ledger = {
  id: "ledger-1",
  name: "Test Ledger",
  cashBalance: 300,
  investmentBalance: 100,
};

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "tx-1",
    ledgerId: "ledger-1",
    date: new Date(),
    description: "Paycheck",
    amount: 70,
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

const rowText = (label: string) =>
  screen.getByText(label).parentElement?.textContent;

describe("LedgerSummaryCards", () => {
  it("breaks the total into cash and invested with showSplit", () => {
    render(
      <LedgerSummaryCards ledger={ledger} transactions={[]} showSplit={true} />,
    );
    expect(
      screen.getByText(LEDGER_DETAIL_COPY.totalSubLabel("$300.00", "$100.00")),
    ).toBeDefined();
  });

  it("shows the invested share with showSplit", () => {
    render(
      <LedgerSummaryCards ledger={ledger} transactions={[]} showSplit={true} />,
    );
    expect(screen.getByText("25%")).toBeDefined();
  });

  it("shows only the total without showSplit", () => {
    render(<LedgerSummaryCards ledger={ledger} transactions={[]} />);
    expect(
      screen.getByText(LEDGER_DETAIL_COPY.totalSectionTitle).parentElement
        ?.textContent,
    ).toBe(`${LEDGER_DETAIL_COPY.totalSectionTitle}$400.00`);
  });

  it("nets this month's deposits and expenses", () => {
    render(
      <LedgerSummaryCards
        ledger={ledger}
        transactions={[
          makeTransaction(),
          makeTransaction({
            id: "tx-2",
            amount: 25,
            type: BudgetLedgerTransactionType.Expense,
          }),
        ]}
      />,
    );
    expect(rowText(LEDGER_DETAIL_COPY.monthNetLabel)).toContain("$45.00");
  });

  it("leaves other months out of this month's deposits", () => {
    render(
      <LedgerSummaryCards
        ledger={ledger}
        transactions={[makeTransaction({ date: new Date(2020, 0, 15) })]}
      />,
    );
    expect(rowText(LEDGER_DETAIL_COPY.monthDepositsLabel)).toContain("$0.00");
  });

  it("shows no figures while loading", () => {
    render(
      <LedgerSummaryCards ledger={ledger} transactions={[]} isLoading={true} />,
    );
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  it("says how far an overspent ledger is overspent", () => {
    render(
      <LedgerSummaryCards
        ledger={{ ...ledger, cashBalance: -25, investmentBalance: 0 }}
        transactions={[]}
      />,
    );
    expect(
      screen.getByText(LEDGER_DETAIL_COPY.overspentNotice("$25.00")),
    ).toBeDefined();
  });

  it("shows the overspent total as negative", () => {
    render(
      <LedgerSummaryCards
        ledger={{ ...ledger, cashBalance: -25, investmentBalance: 0 }}
        transactions={[]}
      />,
    );
    expect(screen.getByText("-$25.00")).toBeDefined();
  });

  it("has no overspent notice when cash is not negative", () => {
    render(<LedgerSummaryCards ledger={ledger} transactions={[]} />);
    expect(screen.queryByTestId("overspent-notice")).toBeNull();
  });
});
