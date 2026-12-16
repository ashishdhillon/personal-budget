import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { ClosedGoalNotice } from "@/components/goal-purchase/ClosedGoalNotice";

const meta: Meta<typeof ClosedGoalNotice> = {
  component: ClosedGoalNotice,
  title: "GoalPurchase/ClosedGoalNotice",
  args: { closedAt: "2026-02-20", onReopen: fn() },
};

export default meta;
type Story = StoryObj<typeof ClosedGoalNotice>;

export const Default: Story = {};

export const ReopeningCancelsPurchase: Story = {
  args: { cancelledPurchaseAmount: 150 },
};
