import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { ReopenGoalDialog } from "@/components/goal-purchase/ReopenGoalDialog";

const meta: Meta<typeof ReopenGoalDialog> = {
  component: ReopenGoalDialog,
  title: "GoalPurchase/ReopenGoalDialog",
  args: { onReopen: fn() },
};

export default meta;
type Story = StoryObj<typeof ReopenGoalDialog>;

export const Default: Story = {
  args: { purchaseAmount: 150 },
};
