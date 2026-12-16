import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  ledgerDetailStoryArgs,
  mockLedger,
} from "@/components/ledger-detail/LedgerDetailView-stories/fixtures";

// The stories at phone, tablet and desktop widths are in LedgerDetailView.layout.stories.tsx.
const meta: Meta<typeof LedgerDetailView> = {
  title: "Ledgers/LedgerDetailView",
  component: LedgerDetailView,
  parameters: { layout: "fullscreen" },
  args: ledgerDetailStoryArgs,
};

export default meta;
type Story = StoryObj<typeof LedgerDetailView>;

export const Default: Story = {};

export const NoCashCap: Story = {
  args: {
    ledger: { ...mockLedger, cashCap: undefined },
  },
};

export const EmptyState: Story = {
  args: {
    transactions: [],
    savingsGoals: [],
  },
};

export const WithoutSplit: Story = {
  args: {
    ledger: { ...mockLedger, cashCap: undefined, investmentBalance: 0 },
  },
};

export const NewLedger: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 0,
      investmentBalance: 0,
    },
    transactions: [],
    savingsGoals: [],
  },
};

export const LoadError: Story = {
  args: {
    ledger: undefined,
    transactions: [],
    savingsGoals: [],
    ledgerState: "error",
    transactionsState: "error",
    goalsState: "error",
  },
};

export const Loading: Story = {
  args: {
    ledger: undefined,
    transactions: [],
    savingsGoals: [],
    ledgerState: "loading",
    transactionsState: "loading",
    goalsState: "loading",
  },
};
