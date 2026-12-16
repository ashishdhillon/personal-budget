import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerTransactionGoalNote } from "@/components/ledger-transactions/LedgerTransactionGoalNote";

const meta = {
  component: LedgerTransactionGoalNote,
} satisfies Meta<typeof LedgerTransactionGoalNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LinkedGoal: Story = {
  args: {
    goalLink: {
      goalId: "vacation",
      goalName: "Vacation",
      isGoalDeleted: false,
    },
  },
};

export const DeletedGoal: Story = {
  args: {
    goalLink: { goalId: "sofa", isGoalDeleted: true },
  },
};

export const GoalNotLoaded: Story = {
  args: {
    goalLink: { goalId: "sofa", isGoalDeleted: false },
  },
};

export const GoalTransfer: Story = {
  args: { isGoalTransfer: true },
};
