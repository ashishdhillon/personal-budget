import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MonthlyAggregationSummaryView } from "@/components/investments/MonthlyAggregationSummaryView";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof MonthlyAggregationSummaryView> = {
  component: MonthlyAggregationSummaryView,
  title: "Investments/MonthlyAggregationSummaryView",
};

export default meta;
type Story = StoryObj<typeof MonthlyAggregationSummaryView>;

export const Empty: Story = {
  args: {
    rows: [],
  },
};

export const WithRows: Story = {
  args: {
    rows: [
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
      makeLedgerMonthFigures({
        cashBalance: 900,
        investmentBalance: 3500,
        ledgerId: "ledger-emergency",
        ledgerName: "Emergency",
        monthlyInvestmentTarget: 0,
      }),
    ],
  },
};
