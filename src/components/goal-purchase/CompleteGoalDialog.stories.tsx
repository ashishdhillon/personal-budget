import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { CompleteGoalDialog } from "./CompleteGoalDialog";

const meta: Meta<typeof CompleteGoalDialog> = {
  component: CompleteGoalDialog,
  title: "GoalPurchase/CompleteGoalDialog",
  args: { onComplete: fn() },
};

export default meta;
type Story = StoryObj<typeof CompleteGoalDialog>;

export const Default: Story = {
  args: { goalName: "Trip to Lisbon" },
};
