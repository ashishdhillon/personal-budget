import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

import { AllocationDashboardView } from "./AllocationDashboardView";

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
