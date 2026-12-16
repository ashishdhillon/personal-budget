import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerList } from "@/components/ledgers/LedgerList";

const meta: Meta<typeof LedgerList> = {
  component: LedgerList,
  title: "Ledgers/LedgerList",
  args: {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onNewLedger: () => {},
    onEditLedger: () => Promise.resolve(),
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteLedger: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof LedgerList>;

export const Empty: Story = {
  args: {
    ledgers: [],
    isLoading: false,
  },
};

export const Loading: Story = {
  args: {
    ledgers: [],
    isLoading: true,
  },
};

export const LoadError: Story = {
  args: {
    ledgers: [],
    hasError: true,
    isLoading: false,
  },
};

export const WithoutSplit: Story = {
  args: {
    isLoading: false,
    ledgers: [
      {
        id: "1",
        name: "Everyday Spending",
        cashBalance: 1250.0,
        investmentBalance: 0,
        goalsCount: 1,
      },
      {
        id: "2",
        name: "Vacation",
        cashBalance: 300.5,
        investmentBalance: 0,
        goalsCount: 0,
      },
    ],
  },
};

export const Populated: Story = {
  args: {
    isLoading: false,
    ledgers: [
      {
        id: "1",
        name: "Everyday Spending",
        cashCap: 2000,
        cashBalance: 1250.0,
        investmentBalance: 500.0,
        goalsCount: 2,
      },
      {
        id: "2",
        name: "Emergency Fund",
        cashCap: undefined,
        cashBalance: 8500.75,
        investmentBalance: 0,
        goalsCount: 0,
      },
      {
        id: "3",
        name: "Vacation",
        cashCap: 5000,
        cashBalance: 300.5,
        investmentBalance: 1200.0,
        goalsCount: 1,
      },
    ],
  },
};

export const WithActivity: Story = {
  args: {
    isLoading: false,
    ledgers: (Populated.args?.ledgers ?? []).map((ledger, index) =>
      index === 1
        ? ledger
        : {
            ...ledger,
            lastActivity: {
              date: index === 0 ? "2026-12-03" : "2026-12-01",
              amount: index === 0 ? -42.17 : 300,
            },
          },
    ),
  },
};

export const WithOverspentLedger: Story = {
  args: {
    isLoading: false,
    ledgers: [
      ...(Populated.args?.ledgers ?? []),
      {
        id: "4",
        name: "Dining Out",
        cashCap: 300,
        cashBalance: -42.5,
        investmentBalance: 0,
        goalsCount: 0,
      },
    ],
  },
};

export const LedgerWithoutCap: Story = {
  args: {
    isLoading: false,
    ledgers: [
      {
        id: "1",
        name: "Open Savings",
        cashCap: undefined,
        cashBalance: 4200.0,
        investmentBalance: 800.0,
        goalsCount: 0,
      },
    ],
  },
};

export const Mobile: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
  args: {
    isLoading: false,
    ledgers: [
      {
        id: "1",
        name: "Everyday Spending",
        cashCap: 2000,
        cashBalance: 1250.0,
        investmentBalance: 500.0,
        goalsCount: 2,
      },
      {
        id: "2",
        name: "Emergency Fund",
        cashCap: undefined,
        cashBalance: 8500.75,
        investmentBalance: 0,
        goalsCount: 0,
      },
      {
        id: "3",
        name: "Dining Out",
        cashCap: 300,
        cashBalance: -42.5,
        investmentBalance: 0,
        goalsCount: 0,
      },
    ],
  },
};
