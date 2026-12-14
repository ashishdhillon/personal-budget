import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeHoldingSplitRow,
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeLedgerMonthFigures,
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
    currentPercent: 25,
    targetPercent: 25,
  }),
  makeInvestmentAccount({
    id: "acct-bonds",
    name: "Bonds (BND)",
    currentPercent: 20,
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

const withBalances = makeInvestmentsSummary({
  margin: 0,
  marginPending: false,
  totalInvested: 8550,
  holdingSplit: [
    makeHoldingSplitRow({ amount: 330 }),
    makeHoldingSplitRow({
      accountId: "acct-intl",
      accountName: "Intl Stocks (VXUS)",
      amount: 0,
    }),
    makeHoldingSplitRow({
      accountId: "acct-bonds",
      accountName: "Bonds (BND)",
      amount: 0,
    }),
  ],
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

export const WithData: Story = {
  args: base,
};

export const WithAccountBalances: Story = {
  args: { ...base, summary: withBalances },
};

export const NetSell: Story = {
  args: {
    ...base,
    posture: Posture.Conservative,
    summary: makeInvestmentsSummary({
      buysTotal: 0,
      recommendedAmount: -240,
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
      recommendedAmount: 0,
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
