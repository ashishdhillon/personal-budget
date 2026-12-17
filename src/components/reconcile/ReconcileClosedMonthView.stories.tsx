import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileClosedMonthView } from "@/components/reconcile/ReconcileClosedMonthView";
import { makeClosedMonth } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof ReconcileClosedMonthView> = {
  component: ReconcileClosedMonthView,
  title: "Reconcile/ReconcileClosedMonthView",
};

export default meta;
type Story = StoryObj<typeof ReconcileClosedMonthView>;

export const Closed: Story = {
  args: { closed: makeClosedMonth(), month: "2026-11" },
};

export const ClosedWithoutResult: Story = {
  args: {
    closed: makeClosedMonth({
      accounts: [{ id: "account-a", name: "Checking" }],
      outcome: {
        completeness: { isComplete: false, missingAccountIds: ["account-a"] },
        estimatedExpenseIds: ["electric"],
        holdingsNeeded: false,
        missingCardIds: [],
        missingHoldingIds: [],
        result: undefined,
      },
    }),
    month: "2026-11",
  },
};

export const NothingEntered: Story = {
  args: { month: "2026-10" },
};

export const Unshowable: Story = {
  args: { isUnshowable: true, month: "2026-10" },
};
