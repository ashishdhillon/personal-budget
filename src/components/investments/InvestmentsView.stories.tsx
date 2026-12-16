import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { InvestmentsView } from "@/components/investments/InvestmentsView";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeHoldingSplitRow,
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeLedgerMonthFigures,
  makeSavedRecommendation,
  makeTradeBreakdown,
} from "@/lib/reconciliation/fixtures";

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
    // The ledgers net out to a $330 buy: $450 bought, $120 sold.
    trade: makeTradeBreakdown({ ledgerTarget: 330, margin: 0 }),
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
        trade: makeTradeBreakdown({
          ahead: 240,
          amount: -240,
          ledgerTarget: -240,
          margin: 0,
          posture: Posture.Conservative,
          rule: "conservativeSale",
        }),
      }),
      sellsTotal: 240,
    }),
  },
};

/** The ledgers ask for a buy, but investments are already further ahead. */
export const AheadOfLedgers: Story = {
  args: {
    ...base,
    summary: makeInvestmentsSummary({
      buysTotal: 600,
      recommendation: makeSavedRecommendation({
        holdingSplit: [],
        recommendedAmount: 0,
        trade: makeTradeBreakdown({
          ahead: 150,
          amount: 0,
          ledgerTarget: 600,
          margin: 750,
        }),
      }),
      sellsTotal: 0,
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
