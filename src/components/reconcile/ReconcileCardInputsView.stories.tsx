import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileCardInputsView } from "@/components/reconcile/ReconcileCardInputsView";

const meta: Meta<typeof ReconcileCardInputsView> = {
  title: "Reconcile/ReconcileCardInputsView",
  component: ReconcileCardInputsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileCardInputsView>;

export const Blank: Story = {
  args: {
    cardBalances: {},
    cards: [
      { id: "rewards", name: "Rewards Card" },
      { id: "store", name: "Store card" },
    ],
    onCardBalancesChange: () => undefined,
  },
};

export const Entered: Story = {
  args: {
    ...Blank.args,
    cardBalances: {
      store: { statementBalance: 80, totalBalance: 80 },
      rewards: { statementBalance: 500, totalBalance: 700 },
    },
  },
};

export const PartlyPaid: Story = {
  args: {
    ...Blank.args,
    cardBalances: {
      store: { statementBalance: 80, totalBalance: 0 },
      rewards: { statementBalance: 500, totalBalance: 120 },
    },
  },
};

export const StatementOnly: Story = {
  args: {
    ...Blank.args,
    cardBalances: {
      store: { statementBalance: 80 },
      rewards: { statementBalance: 500 },
    },
  },
};

export const WithPastMonth: Story = {
  args: {
    ...Entered.args,
    pastStatementBalances: { rewards: 462.35, store: 75 },
  },
};
