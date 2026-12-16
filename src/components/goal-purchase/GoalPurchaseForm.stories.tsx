import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

const meta: Meta<typeof GoalPurchaseForm> = {
  component: GoalPurchaseForm,
  title: "GoalPurchase/GoalPurchaseForm",
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseForm>;

export const Default: Story = {
  args: {
    ledgerCashBalance: 10000,
    ledgerName: "Primary",
    defaultAmount: 1500,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onSubmit: () => {},
  },
};

export const HighValueGoal: Story = {
  args: {
    ledgerCashBalance: 30000,
    ledgerName: "Tech Fund",
    defaultAmount: 25000,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onSubmit: () => {},
  },
};

export const AfterAPurchase: Story = {
  args: {
    ledgerCashBalance: 10000,
    ledgerName: "Travel",
    defaultAmount: 640,
    startBlank: true,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onSubmit: () => {},
  },
};

export const NotEnoughCash: Story = {
  args: {
    ledgerCashBalance: 500,
    ledgerName: "Travel",
    defaultAmount: 640,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onSubmit: () => {},
  },
};

export const NothingLeftToSpend: Story = {
  args: {
    ledgerCashBalance: 10000,
    ledgerName: "Travel",
    defaultAmount: 0,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onSubmit: () => {},
  },
};
