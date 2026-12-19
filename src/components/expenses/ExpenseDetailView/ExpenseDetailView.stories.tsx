import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ExpenseDetailView } from "@/components/expenses/ExpenseDetailView";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const meta: Meta<typeof ExpenseDetailView> = {
  component: ExpenseDetailView,
  title: "Expenses/ExpenseDetailView",
  args: {
    cards: [{ id: "rewards", name: "Rewards Card" }],
    expense: {
      id: "electric",
      name: "Electric Bill",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 120,
    },
    history: {
      average: 139.1,
      months: [
        { amount: 130, estimated: false, month: "2026-11" },
        {
          amount: 110,
          estimated: true,
          month: "2026-10",
          recordedName: "Electric",
        },
        {
          amount: 148.2,
          estimated: false,
          month: "2026-09",
          recordedName: "Electric",
        },
        { estimated: false, month: "2026-08" },
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof ExpenseDetailView>;

export const Populated: Story = {};

export const ChargedToACard: Story = {
  args: {
    expense: {
      cardId: "rewards",
      id: "gym",
      name: "Gym Membership",
      type: ReconciliationExpenseType.NotSetAside,
      typicalAmount: 40,
    },
    history: { months: [{ estimated: false, month: "2026-11" }] },
  },
};

export const HistoryLoading: Story = { args: { history: undefined } };

export const Loading: Story = {
  args: { expense: undefined, history: undefined, isLoading: true },
};

export const LoadError: Story = {
  args: { expense: undefined, hasError: true, history: undefined },
};

export const NotFound: Story = {
  args: { expense: undefined, history: undefined },
};
