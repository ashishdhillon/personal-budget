import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { GoalLedgerField } from "@/components/savings-goals/GoalLedgerField";

const meta: Meta<typeof GoalLedgerField> = {
  component: GoalLedgerField,
  title: "Savings Goals/GoalLedgerField",
  args: {
    ledgers: [
      { id: "ledger-1", name: "Emergency Fund" },
      { id: "ledger-2", name: "Travel" },
    ],
    currentLedgerId: "ledger-1",
    value: "ledger-1",
    onChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof GoalLedgerField>;

export const Movable: Story = {};

export const Moving: Story = {
  args: { value: "ledger-2" },
};

export const LockedByPurchases: Story = {
  args: { isLocked: true },
};
