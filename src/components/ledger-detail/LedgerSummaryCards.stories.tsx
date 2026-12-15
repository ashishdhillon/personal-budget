import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerSummaryCards } from "./LedgerSummaryCards";

const meta: Meta<typeof LedgerSummaryCards> = {
  title: "Ledgers/LedgerSummaryCards",
  component: LedgerSummaryCards,
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3200,
      investmentBalance: 1800,
      cashCap: 5000,
    },
    transactions: [],
    showSplit: true,
  },
};

export default meta;
type Story = StoryObj<typeof LedgerSummaryCards>;

export const WithSplit: Story = {};

export const WithoutSplit: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3200,
      investmentBalance: 0,
    },
    showSplit: false,
  },
};

export const Loading: Story = {
  args: { isLoading: true },
};

export const Overspent: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: -25,
      investmentBalance: 0,
      cashCap: 5000,
    },
  },
};
