import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileClosedInputsView } from "@/components/reconcile/ReconcileClosedInputsView";
import { makeClosedMonth } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof ReconcileClosedInputsView> = {
  component: ReconcileClosedInputsView,
  title: "Reconcile/ReconcileClosedInputsView",
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ReconcileClosedInputsView>;

export const Default: Story = {
  args: { closed: makeClosedMonth() },
};

export const NotAllEntered: Story = {
  args: {
    closed: makeClosedMonth({
      accounts: [
        { balance: 5000, id: "a1", name: "Checking" },
        { id: "a2", name: "Savings" },
      ],
      cards: [{ id: "card-a", name: "Rewards Card", totalBalance: 730 }],
      holdings: [{ id: "holding-a", name: "Index Fund" }],
    }),
  },
};

export const StatementOnly: Story = {
  args: {
    closed: makeClosedMonth({
      cards: [{ id: "card-a", name: "Rewards Card", statementBalance: 480 }],
    }),
  },
};
