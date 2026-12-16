import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AllocationDashboardView } from "@/components/investments/AllocationDashboardView";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof AllocationDashboardView> = {
  component: AllocationDashboardView,
  title: "Investments/AllocationDashboardView",
  args: {
    onAdd: () => undefined,
    onDelete: () => undefined,
    onEdit: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof AllocationDashboardView>;

export const Empty: Story = {
  args: {
    accounts: [],
  },
};

export const TargetsNotFull: Story = {
  args: {
    accounts: [
      makeInvestmentAccount({
        id: "acc-stocks",
        name: "Stocks",
        targetPercent: 60,
      }),
    ],
  },
};

export const WithTargets: Story = {
  args: {
    accounts: [
      makeInvestmentAccount({
        id: "acc-stocks",
        name: "Stocks",
        targetPercent: 60,
      }),
      makeInvestmentAccount({
        id: "acc-bonds",
        name: "Bonds",
        targetPercent: 30,
      }),
      makeInvestmentAccount({
        id: "acc-intl",
        name: "International",
        targetPercent: 10,
      }),
    ],
  },
};

const threeHoldings = [
  makeInvestmentAccount({
    id: "acc-stocks",
    name: "Stocks",
    targetPercent: 60,
  }),
  makeInvestmentAccount({ id: "acc-bonds", name: "Bonds", targetPercent: 30 }),
  makeInvestmentAccount({
    id: "acc-intl",
    name: "International",
    targetPercent: 10,
  }),
];

export const WithCurrentAllocation: Story = {
  args: {
    accounts: threeHoldings,
    allocation: {
      complete: true,
      month: "2026-11",
      shares: {
        "acc-bonds": { deviation: -2.5, percent: 27.5 },
        "acc-intl": { deviation: -10, percent: 0 },
        "acc-stocks": { deviation: 12.5, percent: 72.5 },
      },
    },
  },
};

export const HoldingAddedSince: Story = {
  args: {
    accounts: threeHoldings,
    allocation: {
      complete: false,
      month: "2026-11",
      shares: {
        "acc-bonds": { deviation: -2.5, percent: 27.5 },
        "acc-stocks": { deviation: 12.5, percent: 72.5 },
      },
    },
  },
};
