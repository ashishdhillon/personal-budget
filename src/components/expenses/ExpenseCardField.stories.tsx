import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ExpenseCardField } from "@/components/expenses/ExpenseCardField";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const meta: Meta<typeof ExpenseCardField> = {
  title: "Expenses/ExpenseCardField",
  component: ExpenseCardField,
};

export default meta;

type Story = StoryObj<typeof ExpenseCardField>;

export const NotCharged: Story = {
  args: {
    cardId: undefined,
    cards: [
      { id: "rewards", name: "Rewards Card" },
      { id: "store", name: "Store card" },
    ],
    onCardIdChange: () => undefined,
  },
};

export const ChargedToCard: Story = {
  args: { ...NotCharged.args, cardId: "rewards" },
};

export const ReplacesOlderSetting: Story = {
  args: {
    ...NotCharged.args,
    expense: {
      id: "e1",
      name: "Card charges",
      type: ReconciliationExpenseType.RunningBalance,
      typicalAmount: 650,
    },
  },
};

export const CardsNotLoaded: Story = {
  args: { ...NotCharged.args, cards: undefined },
};

export const OlderSettingWithoutCards: Story = {
  args: { ...ReplacesOlderSetting.args, cards: [] },
};
