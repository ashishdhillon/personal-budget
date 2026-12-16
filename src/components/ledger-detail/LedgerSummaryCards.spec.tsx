import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LedgerSummaryCards } from "@/components/ledger-detail/LedgerSummaryCards";
import { calendarDayOf, todayCalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { Ledger } from "@/lib/types";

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
    date: todayCalendarDay(),
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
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
        transactions={[makeTransaction({ date: "2020-01-15" })]}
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

  describe("this month's change in cash and invested", () => {
    const now = new Date();
    const lastMonth = calendarDayOf(
      new Date(now.getFullYear(), now.getMonth() - 1, 15),
    );
    const thisMonth = calendarDayOf(
      new Date(now.getFullYear(), now.getMonth(), 1),
    );
    const cappedLedger: Ledger = { ...ledger, cashCap: 3200 };
    const fullDeposit = makeTransaction({
      amount: 5000,
      date: lastMonth,
      id: "tx-0",
    });
    // The change and, after it, the tooltip's screen-reader label.
    const changeText = (testId: string) =>
      screen.getByTestId(testId).textContent;

    it("shows a buy as a rise in invested", () => {
      render(
        <LedgerSummaryCards
          ledger={cappedLedger}
          transactions={[
            fullDeposit,
            makeTransaction({ amount: 1500, date: thisMonth }),
          ]}
          showSplit={true}
        />,
      );
      expect(changeText("invested-month-change")).toContain(
        LEDGER_DETAIL_COPY.monthChange("+$1,500.00"),
      );
    });

    it("shows a sale as a fall in invested", () => {
      render(
        <LedgerSummaryCards
          ledger={cappedLedger}
          transactions={[
            fullDeposit,
            makeTransaction({
              amount: 3500,
              date: thisMonth,
              type: BudgetLedgerTransactionType.Expense,
            }),
          ]}
          showSplit={true}
        />,
      );
      expect(changeText("invested-month-change")).toContain(
        LEDGER_DETAIL_COPY.monthChange("-$300.00"),
      );
    });

    it("shows the cash spent before a sale as a fall in cash", () => {
      render(
        <LedgerSummaryCards
          ledger={cappedLedger}
          transactions={[
            fullDeposit,
            makeTransaction({
              amount: 3500,
              date: thisMonth,
              type: BudgetLedgerTransactionType.Expense,
            }),
          ]}
          showSplit={true}
        />,
      );
      expect(changeText("cash-month-change")).toContain(
        LEDGER_DETAIL_COPY.monthChange("-$3,200.00"),
      );
    });

    it("shows no change in invested when the month stays within cash", () => {
      render(
        <LedgerSummaryCards
          ledger={cappedLedger}
          transactions={[
            fullDeposit,
            makeTransaction({
              amount: 200,
              date: thisMonth,
              type: BudgetLedgerTransactionType.Expense,
            }),
          ]}
          showSplit={true}
        />,
      );
      expect(changeText("invested-month-change")).toContain(
        LEDGER_DETAIL_COPY.monthChange("$0.00"),
      );
    });

    it("labels the change as this month's for screen readers", () => {
      render(
        <LedgerSummaryCards
          ledger={cappedLedger}
          transactions={[fullDeposit]}
          showSplit={true}
        />,
      );
      expect(screen.getByTestId("cash-month-change").textContent).toContain(
        LEDGER_DETAIL_COPY.monthChangeHint,
      );
    });

    it("shows an overspend this month as a fall in cash", () => {
      render(
        <LedgerSummaryCards
          ledger={{ ...cappedLedger, cashBalance: -300, investmentBalance: 0 }}
          transactions={[
            makeTransaction({
              amount: 300,
              date: thisMonth,
              type: BudgetLedgerTransactionType.Expense,
            }),
          ]}
          showSplit={true}
        />,
      );
      expect(changeText("cash-month-change")).toContain(
        LEDGER_DETAIL_COPY.monthChange("-$300.00"),
      );
    });

    it("shows no change without a cash / invested split", () => {
      render(
        <LedgerSummaryCards
          ledger={ledger}
          transactions={[makeTransaction({ date: thisMonth })]}
        />,
      );
      expect(screen.queryByTestId("cash-month-change")).toBeNull();
    });
  });

  // happy-dom has no layout, so this pins the classes; the LargeBalancesTablet
  // story measures the cards at 768px (#809).
  it("gives the total its own row at tablet width with showSplit", () => {
    render(
      <LedgerSummaryCards ledger={ledger} transactions={[]} showSplit={true} />,
    );
    const totalCard = screen.getByText(
      LEDGER_DETAIL_COPY.totalSectionTitle,
    ).parentElement;
    expect(totalCard?.className).toContain("md:col-span-2");
  });
});
