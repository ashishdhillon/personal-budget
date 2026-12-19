import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  LEDGER_INVESTMENT_TABLE_COPY,
  MONTHLY_AGGREGATION_SUMMARY_COPY,
} from "@/components/investments/copy";
import { MonthlyAggregationSummaryView } from "@/components/investments/MonthlyAggregationSummaryView";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

const baseRows = [
  makeLedgerMonthFigures({
    cashBalance: 4200,
    investmentBalance: 12000,
    monthlyInvestmentTarget: 800,
  }),
  makeLedgerMonthFigures({
    cashBalance: 1600,
    investmentBalance: 8400,
    ledgerId: "ledger-travel-fund",
    ledgerName: "Travel Fund",
    monthlyInvestmentTarget: -360,
  }),
];

describe("MonthlyAggregationSummaryView — column headers", () => {
  it("renders the Ledger column header", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(
      screen.getByText(LEDGER_INVESTMENT_TABLE_COPY.columnLedger),
    ).toBeDefined();
  });

  it("renders the Cash column header", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(
      screen.getByText(LEDGER_INVESTMENT_TABLE_COPY.columnCash),
    ).toBeDefined();
  });

  it("renders the Invested column header", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(
      screen.getByText(LEDGER_INVESTMENT_TABLE_COPY.columnInvested),
    ).toBeDefined();
  });

  it("renders the Net buy / sell column header", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(
      screen.getByText(LEDGER_INVESTMENT_TABLE_COPY.columnNetBuySell),
    ).toBeDefined();
  });
});

describe("MonthlyAggregationSummaryView — row data", () => {
  it("renders a ledger name", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("Primary")).toBeDefined();
  });

  it("renders the cash balance formatted as currency", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("$4,200.00")).toBeDefined();
  });

  it("renders the investment balance formatted as currency", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("$12,000.00")).toBeDefined();
  });

  it("renders a positive net buy/sell formatted as currency", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("$800.00")).toBeDefined();
  });

  it("renders a negative net buy/sell formatted as currency", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("-$360.00")).toBeDefined();
  });
});

describe("MonthlyAggregationSummaryView — net buy/sell colour", () => {
  it("leaves a net sell in the default colour", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("-$360.00").className).not.toMatch(
      /text-(green|red|destructive)/,
    );
  });

  it("shows a net buy in green", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByText("$800.00").className).toContain("text-green-600");
  });
});

// happy-dom has no layout, so this pins the Tailwind class. The
// InvestmentsView Layout story measures the real layout.
describe("MonthlyAggregationSummaryView — table scrolling", () => {
  it("scrolls the table inside its own box", () => {
    render(<MonthlyAggregationSummaryView rows={baseRows} />);
    expect(screen.getByRole("table").parentElement?.className).toContain(
      "overflow-x-auto",
    );
  });
});

describe("MonthlyAggregationSummaryView — empty state", () => {
  it("renders the empty state message when rows is empty", () => {
    render(<MonthlyAggregationSummaryView rows={[]} />);
    expect(
      screen.getByText(MONTHLY_AGGREGATION_SUMMARY_COPY.noLedgerData),
    ).toBeDefined();
  });

  it("does not render table headers when rows is empty", () => {
    render(<MonthlyAggregationSummaryView rows={[]} />);
    expect(
      screen.queryByText(LEDGER_INVESTMENT_TABLE_COPY.columnLedger),
    ).toBeNull();
  });
});
