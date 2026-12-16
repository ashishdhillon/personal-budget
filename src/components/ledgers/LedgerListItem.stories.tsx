import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerListItemView } from "@/components/ledgers/LedgerListItem";

const sampleLedger = {
  id: "1",
  name: "Everyday Spending",
  cashCap: 2000,
  cashBalance: 1250.0,
  investmentBalance: 500.0,
  goalsCount: 2,
};

const meta: Meta<typeof LedgerListItemView> = {
  component: LedgerListItemView,
  title: "Ledgers/LedgerListItem",
  decorators: [
    (Story) => (
      <table>
        <tbody>
          <Story />
        </tbody>
      </table>
    ),
  ],
  args: {
    ledger: sampleLedger,
    showSplit: true,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onEdit: async () => {},
    deleteDialogOpen: false,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteDialogOpenChange: () => {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteMenuClick: () => {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteConfirm: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof LedgerListItemView>;

export const Default: Story = {};

export const WithNoCashCap: Story = {
  args: {
    ledger: {
      ...sampleLedger,
      cashCap: undefined,
    },
  },
};

export const WithoutSplit: Story = {
  args: {
    ledger: { ...sampleLedger, cashCap: undefined, investmentBalance: 0 },
    showSplit: false,
  },
};

export const WithNoGoals: Story = {
  args: {
    ledger: {
      ...sampleLedger,
      goalsCount: 0,
    },
  },
};

export const WithActivity: Story = {
  args: {
    ledger: {
      ...sampleLedger,
      lastActivity: { date: new Date(2026, 11, 3), amount: -42.17 },
    },
  },
};

export const WithNoActivity: Story = {
  args: {
    ledger: {
      ...sampleLedger,
      lastActivity: undefined,
    },
  },
};

export const DeleteDialogOpen: Story = {
  args: {
    deleteDialogOpen: true,
  },
};

export const Overspent: Story = {
  args: {
    ledger: { ...sampleLedger, cashBalance: -42.5, investmentBalance: 0 },
  },
};
