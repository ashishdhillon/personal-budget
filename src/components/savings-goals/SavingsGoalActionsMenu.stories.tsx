import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SavingsGoalActionsMenu } from "@/components/savings-goals/SavingsGoalActionsMenu";

const meta: Meta<typeof SavingsGoalActionsMenu> = {
  component: SavingsGoalActionsMenu,
  title: "Savings Goals/SavingsGoalActionsMenu",
  args: {
    goal: {
      id: "goal-2",
      ledgerId: "ledger-1",
      name: "Vacation",
      targetAmount: 2000,
      fundedAmount: 750,
      owedAmount: 0,
      priority: 2,
      kind: "single",
      purchases: [],
      closedPeriods: [],
    },
    nextGoalId: "goal-3",
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteMenuClick: () => {},
    onReorder: () => undefined,
    open: true,
    prevGoalId: "goal-1",
  },
};

export default meta;
type Story = StoryObj<typeof SavingsGoalActionsMenu>;

/** A goal in the middle of the list: both moves are available. */
export const Middle: Story = {};

/** The top goal: "Move up" is disabled. */
export const First: Story = { args: { prevGoalId: undefined } };

/** The bottom goal: "Move down" is disabled. */
export const Last: Story = { args: { nextGoalId: undefined } };

/** A swap is still saving: both moves are disabled until it settles. */
export const ReorderSaving: Story = { args: { reorderDisabled: true } };

export const Closed: Story = { args: { open: undefined } };
