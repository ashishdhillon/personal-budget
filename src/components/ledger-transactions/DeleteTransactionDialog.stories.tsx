import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { DeleteTransactionDialog } from "@/components/ledger-transactions/DeleteTransactionDialog";

const meta: Meta<typeof DeleteTransactionDialog> = {
  component: DeleteTransactionDialog,
  title: "Ledgers/DeleteTransactionDialog",
  args: { open: true, onConfirm: fn(), onOpenChange: fn() },
};

export default meta;
type Story = StoryObj<typeof DeleteTransactionDialog>;

export const Default: Story = {};

export const GoalPurchase: Story = {
  args: { goalName: "Vacation" },
};

export const DeletedGoalPurchase: Story = { args: { isGoalDeleted: true } };

export const CompletedSinglePurchaseGoal: Story = {
  args: { goalName: "Concert tickets", closedGoalKind: "single" },
};

export const CompletedMultiPurchaseGoal: Story = {
  args: { goalName: "Vacation", closedGoalKind: "multi" },
};
