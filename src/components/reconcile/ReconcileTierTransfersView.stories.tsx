import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileTierTransfersView } from "@/components/reconcile/ReconcileTierTransfersView";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const meta: Meta<typeof ReconcileTierTransfersView> = {
  component: ReconcileTierTransfersView,
  title: "Reconcile/ReconcileTierTransfersView",
};

export default meta;
type Story = StoryObj<typeof ReconcileTierTransfersView>;

export const EmptyState: Story = {
  args: { transfers: [] },
};

export const NothingToMove: Story = {
  args: { hasGap: true, transfers: [] },
};

export const EmptyStateAfterBuy: Story = {
  args: { trade: "buy", transfers: [] },
};

export const NothingToMoveAfterBuy: Story = {
  args: { hasGap: true, trade: "buy", transfers: [] },
};

export const EmptyStateAfterSale: Story = {
  args: { trade: "sell", transfers: [] },
};

export const NothingToMoveAfterSale: Story = {
  args: { hasGap: true, trade: "sell", transfers: [] },
};

export const SingleTransfer: Story = {
  args: {
    transfers: [
      {
        amount: 1200,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.ShortTerm,
      },
    ],
  },
};

export const MultipleTransfers: Story = {
  args: {
    transfers: [
      {
        amount: 2000,
        from: ReconciliationAccountTier.ShortTerm,
        to: ReconciliationAccountTier.Reserve,
      },
      {
        amount: 5000,
        from: ReconciliationAccountTier.Reserve,
        to: ReconciliationAccountTier.LongTerm,
      },
    ],
  },
};
