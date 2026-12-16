import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileResultsView } from "@/components/reconcile/ReconcileResultsView";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const meta: Meta<typeof ReconcileResultsView> = {
  title: "Reconcile/ReconcileResultsView",
  component: ReconcileResultsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileResultsView>;

const holdings = [
  { id: "stocks", name: "Total market", targetPercent: 60 },
  { id: "bonds", name: "Bonds", targetPercent: 40 },
];

export const Buy: Story = {
  args: {
    holdings,
    posture: Posture.Balanced,
    result: {
      cashBalances: { longTerm: 5000, reserve: 1000, shortTerm: 3000 },
      cashGap: 0,
      grossInvestmentTarget: 400,
      holdingAllocations: [
        { accountId: "stocks", allocatedAmount: 0 },
        { accountId: "bonds", allocatedAmount: 230 },
      ],
      investmentMargin: 120,
      ledgerCash: 250,
      recommendedInvestment: 230,
      tierTargets: { longTerm: 4170, reserve: 2000, shortTerm: 2600 },
      tierTransfers: [
        {
          amount: 400,
          from: ReconciliationAccountTier.ShortTerm,
          to: ReconciliationAccountTier.Reserve,
        },
        {
          amount: 600,
          from: ReconciliationAccountTier.LongTerm,
          to: ReconciliationAccountTier.Reserve,
        },
      ],
      unallocatedCash: 3920,
    },
  },
};

export const DeletedHolding: Story = {
  args: { ...Buy.args, holdings: [] },
};

export const EstimatedBills: Story = {
  args: { ...Buy.args, estimatedBillCount: 2 },
};

export const BuyAfterTransfers: Story = {
  args: {
    holdings,
    posture: Posture.Aggressive,
    result: {
      cashBalances: { longTerm: 100, reserve: 2000, shortTerm: 3000 },
      cashGap: 0,
      grossInvestmentTarget: 230,
      holdingAllocations: [{ accountId: "bonds", allocatedAmount: 230 }],
      investmentMargin: 0,
      ledgerCash: 250,
      recommendedInvestment: 230,
      tierTargets: { longTerm: 270, reserve: 2000, shortTerm: 2600 },
      tierTransfers: [
        {
          amount: 400,
          from: ReconciliationAccountTier.ShortTerm,
          to: ReconciliationAccountTier.LongTerm,
        },
      ],
      unallocatedCash: 20,
    },
  },
};

export const BuyWithoutEnoughCash: Story = {
  args: {
    holdings,
    posture: Posture.Aggressive,
    result: {
      cashBalances: { longTerm: 0, reserve: 2000, shortTerm: 2600 },
      cashGap: 500,
      grossInvestmentTarget: 500,
      holdingAllocations: [{ accountId: "bonds", allocatedAmount: 500 }],
      investmentMargin: 0,
      ledgerCash: 0,
      recommendedInvestment: 500,
      tierTargets: { longTerm: 0, reserve: 2000, shortTerm: 2600 },
      tierTransfers: [],
      unallocatedCash: 0,
    },
  },
};

export const Sell: Story = {
  args: {
    holdings,
    posture: Posture.Conservative,
    result: {
      cashBalances: { longTerm: 1000, reserve: 2000, shortTerm: 2600 },
      cashGap: 0,
      grossInvestmentTarget: -300,
      holdingAllocations: [],
      investmentMargin: -50,
      ledgerCash: 0,
      recommendedInvestment: -300,
      tierTargets: { longTerm: 1300, reserve: 2000, shortTerm: 2600 },
      tierTransfers: [],
      unallocatedCash: 1300,
    },
  },
};

export const SellBeforeTransfers: Story = {
  args: {
    holdings,
    posture: Posture.Aggressive,
    result: {
      cashBalances: { longTerm: 100, reserve: 2000, shortTerm: 0 },
      cashGap: 0,
      grossInvestmentTarget: 0,
      holdingAllocations: [],
      investmentMargin: 900,
      ledgerCash: 0,
      recommendedInvestment: -500,
      tierTargets: { longTerm: 0, reserve: 2000, shortTerm: 600 },
      tierTransfers: [
        {
          amount: 600,
          from: ReconciliationAccountTier.LongTerm,
          to: ReconciliationAccountTier.ShortTerm,
        },
      ],
      unallocatedCash: 0,
    },
  },
};

export const CashGap: Story = {
  args: {
    holdings: [],
    posture: Posture.Balanced,
    result: {
      cashBalances: { longTerm: 0, reserve: 0, shortTerm: 1000 },
      cashGap: 5010,
      grossInvestmentTarget: 0,
      holdingAllocations: [],
      investmentMargin: 0,
      ledgerCash: 0,
      recommendedInvestment: 0,
      tierTargets: { longTerm: 0, reserve: 4010, shortTerm: 2000 },
      tierTransfers: [],
      unallocatedCash: 0,
    },
  },
};
