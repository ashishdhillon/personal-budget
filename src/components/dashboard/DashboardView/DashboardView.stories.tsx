import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  DashboardView,
  type DashboardViewProps,
} from "@/components/dashboard/DashboardView";
import {
  makeDashboardGoal,
  makeDashboardLedger,
  makeDashboardProps,
  makeEmptyDashboardProps,
  makeOutcome,
} from "@/components/dashboard/DashboardView/fixtures";
import { makeReconciliationResult } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof DashboardView> = {
  component: DashboardView,
  parameters: { layout: "fullscreen" },
  title: "Dashboard/DashboardView",
};

export default meta;
type Story = StoryObj<typeof DashboardView>;

function withStatus(status: "error" | "loading"): DashboardViewProps {
  const props = makeDashboardProps();
  return {
    accounts: { ...props.accounts, status },
    annuities: { ...props.annuities, status },
    expenses: { ...props.expenses, status },
    goals: { ...props.goals, status },
    investments: { ...props.investments, status },
    ledgers: { ...props.ledgers, status },
    reconcile: { ...props.reconcile, status },
  };
}

export const AllWell: Story = { args: makeDashboardProps() };

/** An overspent ledger, an over-target goal and balances still to enter. */
export const NeedsAttention: Story = {
  args: makeDashboardProps({
    goals: {
      goals: [
        makeDashboardGoal({
          fundedAmount: 1000,
          purchases: [{ amount: 1150, date: "2026-11-02", id: "p1" }],
        }),
      ],
      status: "ready",
    },
    ledgers: {
      ledgers: [
        makeDashboardLedger(),
        makeDashboardLedger({
          cashBalance: -130,
          id: "ledger-2",
          investmentBalance: 0,
          name: "Car Maintenance",
        }),
      ],
      status: "ready",
    },
    reconcile: {
      ...makeDashboardProps().reconcile,
      outcome: makeOutcome({
        missingCardIds: ["card-a"],
        missingHoldingIds: ["acct-stocks", "acct-bonds"],
        result: undefined,
      }),
    },
  }),
};

/** Short of cash with a bill estimated, stale figures, and no last result. */
export const CashGap: Story = {
  args: makeDashboardProps({
    reconcile: {
      ...makeDashboardProps().reconcile,
      isOutOfDate: true,
      lastClosed: { outcome: makeOutcome({ result: undefined }) },
      outcome: makeOutcome({
        estimatedExpenseIds: ["electric"],
        result: makeReconciliationResult({ cashGap: 240, unallocatedCash: 0 }),
      }),
    },
  }),
};

/** A holding that can't be read, so the month has no result. */
export const UnreadableHolding: Story = {
  args: makeDashboardProps({
    reconcile: {
      ...makeDashboardProps().reconcile,
      hasUnreadableHolding: true,
      outcome: makeOutcome({ result: undefined }),
    },
  }),
};

export const Empty: Story = { args: makeEmptyDashboardProps() };

export const Loading: Story = { args: withStatus("loading") };

export const LoadFailed: Story = { args: withStatus("error") };
