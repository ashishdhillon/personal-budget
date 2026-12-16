import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { CloseGoalDialog } from "@/components/goal-purchase/CloseGoalDialog";

const meta: Meta<typeof CloseGoalDialog> = {
  component: CloseGoalDialog,
  title: "GoalPurchase/CloseGoalDialog",
  args: { onClose: fn() },
};

export default meta;
type Story = StoryObj<typeof CloseGoalDialog>;

export const Default: Story = {
  args: { goalName: "Trip to Lisbon", unspentAmount: 500 },
};

export const NothingUnspent: Story = {
  args: { goalName: "Trip to Lisbon", unspentAmount: 0 },
};
