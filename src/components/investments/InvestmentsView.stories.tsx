import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeHoldingSplitRow,
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeLedgerMonthFigures,
  makeSavedRecommendation,
} from "@/lib/reconciliation/fixtures";

import { InvestmentsView } from "./InvestmentsView";

const meta: Meta<typeof InvestmentsView> = {
  component: InvestmentsView,
  title: "Investments/InvestmentsView",
};

export default meta;
type Story = StoryObj<typeof InvestmentsView>;

const accounts = [
  makeInvestmentAccount(),
  makeInvestmentAccount({
    id: "acct-intl",
    name: "Intl Stocks (VXUS)",
    targetPercent: 25,
  }),
  makeInvestmentAccount({
    id: "acct-bonds",
    name: "Bonds (BND)",
    targetPercent: 15,
  }),
];

const ledgerFigures = [
  makeLedgerMonthFigures(),
  makeLedgerMonthFigures({
    cashBalance: 1000,
    cashCap: 1000,
    investmentBalance: 2150,
    ledgerId: "ledger-travel",
    ledgerName: "Travel Fund",
    monthlyInvestmentTarget: -120,
  }),
];

const summary = makeInvestmentsSummary({ totalInvested: 8550 });

const savedSummary = makeInvestmentsSummary({
  recommendation: makeSavedRecommendation({
    holdingSplit: [
      makeHoldingSplitRow({ amount: 240 }),
      makeHoldingSplitRow({
        accountId: "acct-intl",
        accountName: "Intl Stocks (VXUS)",
        amount: 90,
      }),
    ],
    margin: 0,
  }),
  totalInvested: 8550,
});

const base = {
  accounts,
  isLoading: false,
  ledgerFigures,
  onAddHolding: () => undefined,
  onDeleteHolding: () => undefined,
  onEditHolding: () => undefined,
  onPostureChange: () => undefined,
  posture: Posture.Balanced,
  summary,
};

export const Loading: Story = {
  args: { ...base, isLoading: true },
};

export const NotSaved: Story = {
  args: base,
};

export const SavedMonth: Story = {
  args: {
    ...base,
    holdingSnapshot: {
      holdingBalances: {
        "acct-bonds": 1100,
        "acct-intl": 2050,
        "acct-stocks": 5400,
      },
      month: "2026-11",
    },
    summary: savedSummary,
  },
};

export const ChangedSinceSave: Story = {
  args: {
    ...base,
    summary: makeInvestmentsSummary({
      recommendation: makeSavedRecommendation({ change: "different" }),
    }),
  },
};

export const NetSell: Story = {
  args: {
    ...base,
    posture: Posture.Conservative,
    summary: makeInvestmentsSummary({
      buysTotal: 0,
      recommendation: makeSavedRecommendation({
        holdingSplit: [],
        recommendedAmount: -240,
      }),
      sellsTotal: 240,
    }),
  },
};

export const NoInvestmentAccounts: Story = {
  args: { ...base, accounts: [] },
};

export const NoLedgers: Story = {
  args: {
    ...base,
    ledgerFigures: [],
    summary: makeInvestmentsSummary({
      buysTotal: 0,
      sellsTotal: 0,
      totalInvested: 0,
    }),
  },
};

export const RefreshFailed: Story = {
  args: { ...base, refreshFailed: true },
};

export const LoadFailed: Story = {
  args: { ...base, loadFailed: true },
};
