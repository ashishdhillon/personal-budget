import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ExpenseSummary } from "@/components/expenses/ExpenseSummary";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const meta: Meta<typeof ExpenseSummary> = {
  component: ExpenseSummary,
  title: "Expenses/ExpenseSummary",
  args: {
    cards: [{ id: "rewards", name: "Rewards Card" }],
    expense: {
      id: "electric",
      name: "Electric Bill",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 120,
    },
  },
};

export default meta;
type Story = StoryObj<typeof ExpenseSummary>;

export const ShortTerm: Story = {};

export const ChargedToACard: Story = {
  args: {
    expense: {
      cardId: "rewards",
      id: "gym",
      name: "Gym Membership",
      type: ReconciliationExpenseType.NotSetAside,
      typicalAmount: 40,
    },
  },
};
