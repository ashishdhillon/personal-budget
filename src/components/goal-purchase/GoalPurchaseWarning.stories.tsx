import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalPurchaseWarning } from "@/components/goal-purchase/GoalPurchaseWarning";

const meta: Meta<typeof GoalPurchaseWarning> = {
  component: GoalPurchaseWarning,
  title: "GoalPurchase/GoalPurchaseWarning",
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseWarning>;

export const Default: Story = { args: { ledgerCashBalance: 1100 } };

export const NoCash: Story = { args: { ledgerCashBalance: 0 } };
