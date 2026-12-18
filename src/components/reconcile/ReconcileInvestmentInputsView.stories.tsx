import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileInvestmentInputsView } from "@/components/reconcile/ReconcileInvestmentInputsView";

const meta: Meta<typeof ReconcileInvestmentInputsView> = {
  title: "Reconcile/ReconcileInvestmentInputsView",
  component: ReconcileInvestmentInputsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileInvestmentInputsView>;

export const WithHoldings: Story = {
  args: {
    alreadyInvested: 100,
    holdingBalances: { bonds: 4000 },
    holdings: [
      {
        id: "stocks",
        name: "Total market",
        targetPercent: 60,
      },
      { id: "bonds", name: "Bonds", targetPercent: 40 },
    ],
    onAlreadyInvestedChange: () => undefined,
    onHoldingBalanceChange: () => undefined,
  },
};

export const NoHoldings: Story = {
  args: { ...WithHoldings.args, holdings: [] },
};

export const UnreadableHoldings: Story = {
  args: { ...WithHoldings.args, hasUnreadableHolding: true, holdings: [] },
};
