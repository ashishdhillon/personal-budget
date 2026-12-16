import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { CreditCardList } from "@/components/credit-cards/CreditCardList";

const meta: Meta<typeof CreditCardList> = {
  title: "CreditCards/CreditCardList",
  component: CreditCardList,
  args: {
    cards: [],
    onAddCard: () => undefined,
    onDeleteCard: () => undefined,
    onEditCard: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof CreditCardList>;

export const Empty: Story = {};

export const Loading: Story = { args: { isLoading: true } };

export const LoadError: Story = { args: { hasError: true } };

export const Populated: Story = {
  args: {
    cards: [
      { id: "rewards", name: "Rewards Card" },
      { id: "store", name: "Store card" },
    ],
  },
};

export const WithReplaceHint: Story = {
  args: { ...Populated.args, showReplaceHint: true },
};
