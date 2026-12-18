import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileOutcomeView } from "@/components/reconcile/ReconcileOutcomeView";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeInvestmentAccount,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof ReconcileOutcomeView> = {
  title: "Reconcile/ReconcileOutcomeView",
  component: ReconcileOutcomeView,
};

export default meta;

type Story = StoryObj<typeof ReconcileOutcomeView>;

export const Current: Story = {
  args: {
    accounts: [
      {
        id: "savings",
        name: "Savings",
      },
    ],
    cards: [],
    holdings: [
      makeInvestmentAccount({ id: "holding-a", name: "Total market" }),
    ],
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: makeReconciliationResult(),
    },
    posture: Posture.Balanced,
  },
};

export const UnreadableHolding: Story = {
  args: {
    ...Current.args,
    hasUnreadableHolding: true,
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: undefined,
    },
  },
};

export const NoLedgers: Story = {
  args: {
    ...Current.args,
    hasNoLedgers: true,
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: makeReconciliationResult({
        cashGap: 200,
        holdingAllocations: [],
        recommendedInvestment: 0,
      }),
    },
  },
};

export const EstimatedBills: Story = {
  args: {
    ...Current.args,
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
      },
      estimatedExpenseIds: ["power", "water"],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: makeReconciliationResult(),
    },
  },
};

export const RefreshFailed: Story = {
  args: { ...Current.args, refreshFailed: true },
};

export const ClosedWithoutResult: Story = {
  args: {
    ...Current.args,
    isClosed: true,
    outcome: {
      completeness: {
        isComplete: false,
        missingAccountIds: ["savings"],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: undefined,
    },
  },
};
