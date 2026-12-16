import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerListMobileItem } from "@/components/ledgers/LedgerListMobileItem";

const meta: Meta<typeof LedgerListMobileItem> = {
  component: LedgerListMobileItem,
  title: "Ledgers/LedgerListMobileItem",
  decorators: [
    (Story) => (
      <ul className="max-w-sm rounded-xl border">
        <Story />
      </ul>
    ),
  ],
  args: {
    isLast: true,
    ledger: {
      id: "ledger-1",
      name: "Dining Out",
      cashCap: 300,
      cashBalance: 120,
      investmentBalance: 0,
      goalsCount: 2,
    },
  },
};

export default meta;
type Story = StoryObj<typeof LedgerListMobileItem>;

export const Default: Story = {};

export const WithInvestments: Story = {
  args: {
    ledger: {
      id: "ledger-2",
      name: "Emergency Fund",
      cashCap: 1000,
      cashBalance: 1000,
      investmentBalance: 850,
      goalsCount: 0,
    },
  },
};

export const Overspent: Story = {
  args: {
    ledger: {
      id: "ledger-3",
      name: "Long-term Savings",
      cashCap: 1000,
      cashBalance: -150,
      investmentBalance: 0,
      goalsCount: 1,
    },
  },
};
