import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileOutcomeView } from "@/components/reconcile/ReconcileOutcomeView";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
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
        tier: ReconciliationAccountTier.Reserve,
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

export const SavedResultDiffers: Story = {
  args: { ...Current.args, savedResultDifference: "differs" },
};

export const SavedResultCanBeUpdated: Story = {
  args: { ...Current.args, savedResultDifference: "canUpdate" },
};

export const RefreshFailed: Story = {
  args: { ...SavedResultCanBeUpdated.args, refreshFailed: true },
};

export const SavedResultNeedsValues: Story = {
  args: {
    ...Current.args,
    outcome: {
      completeness: {
        isComplete: false,
        missingAccountIds: ["savings"],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: makeReconciliationResult(),
    },
    savedResultDifference: "needsValues",
  },
};
