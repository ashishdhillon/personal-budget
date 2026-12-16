import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AllocationRow } from "@/components/investments/AllocationRow";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof AllocationRow> = {
  component: AllocationRow,
  title: "Investments/AllocationRow",
  args: {
    account: makeInvestmentAccount({ name: "Bonds", targetPercent: 40 }),
    onDelete: () => undefined,
    onEdit: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof AllocationRow>;

export const TargetOnly: Story = {
  args: { month: undefined, share: undefined },
};

export const ComparedWithTarget: Story = {
  args: {
    compareWithTarget: true,
    month: "November 2026",
    share: { deviation: -7.5, percent: 32.5 },
  },
};

export const ShareOnly: Story = {
  args: { month: "November 2026", share: { deviation: -7.5, percent: 32.5 } },
};

export const NoBalanceThatMonth: Story = {
  args: { month: "November 2026", share: undefined },
};
