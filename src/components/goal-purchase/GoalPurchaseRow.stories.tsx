import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { GoalPurchaseRow } from "@/components/goal-purchase/GoalPurchaseRow";

const meta: Meta<typeof GoalPurchaseRow> = {
  component: GoalPurchaseRow,
  title: "GoalPurchase/GoalPurchaseRow",
  decorators: [
    (Story) => (
      <ul className="max-w-md">
        <Story />
      </ul>
    ),
  ],
  args: {
    purchase: {
      id: "p1",
      amount: 400,
      date: "2026-03-09",
      transactionId: "tx-1",
    },
    entry: { description: "Airfare", notes: "Booking ref QX4T7B" },
    onDelete: fn(),
    onEdit: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseRow>;

export const Editable: Story = {};

export const NotInLedger: Story = {
  args: {
    purchase: { id: "p2", amount: 640, date: "2026-03-09" },
    entry: undefined,
  },
};
