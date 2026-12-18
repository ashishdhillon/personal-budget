import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";

import { GOALS_LIST_COPY } from "@/components/goals/copy";
import { GoalsListView } from "@/components/goals/GoalsListView";

const meta: Meta<typeof GoalsListView> = {
  component: GoalsListView,
  title: "Goals/GoalsListView",
};

export default meta;
type Story = StoryObj<typeof GoalsListView>;

const ledgerNames = {
  "ledger-1": "Primary",
  "ledger-2": "Travel Fund",
};

export const ErrorState: Story = {
  args: {
    goals: [],
    ledgerNames,
    isLoading: false,
    error: new Error("Firebase permission denied"),
  },
};

export const Empty: Story = {
  args: {
    goals: [],
    ledgerNames,
    isLoading: false,
  },
};

export const Loading: Story = {
  args: {
    goals: [],
    ledgerNames,
    isLoading: true,
  },
};

export const PartiallyFunded: Story = {
  args: {
    ledgerNames,
    ledgerCashCaps: { "ledger-1": 5000 },
    isLoading: false,
    goals: [
      {
        id: "goal-1",
        ledgerId: "ledger-1",
        name: "Emergency Fund",
        targetAmount: 10000,
        fundedAmount: 3500,
        owedAmount: 0,
        priority: 1,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
      {
        id: "goal-2",
        ledgerId: "ledger-2",
        name: "Vacation to Japan",
        targetAmount: 5000,
        fundedAmount: 1200,
        owedAmount: 0,
        priority: 2,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
    ],
  },
};

export const FullyFunded: Story = {
  args: {
    ledgerNames,
    isLoading: false,
    goals: [
      {
        id: "goal-1",
        ledgerId: "ledger-1",
        name: "Emergency Fund",
        targetAmount: 10000,
        fundedAmount: 10000,
        owedAmount: 0,
        priority: 1,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
    ],
  },
};

export const MixedStates: Story = {
  args: {
    ledgerNames,
    isLoading: false,
    goals: [
      {
        id: "goal-1",
        ledgerId: "ledger-1",
        name: "Emergency Fund",
        targetAmount: 10000,
        fundedAmount: 10000,
        owedAmount: 0,
        priority: 1,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
      {
        id: "goal-2",
        ledgerId: "ledger-2",
        name: "Vacation to Japan",
        targetAmount: 5000,
        fundedAmount: 1200,
        owedAmount: 0,
        priority: 2,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
      {
        id: "goal-3",
        ledgerId: "ledger-1",
        name: "New Car",
        targetAmount: 25000,
        fundedAmount: 8000,
        owedAmount: 0,
        priority: 3,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
      {
        id: "goal-4",
        ledgerId: "ledger-2",
        name: "Home Renovation",
        targetAmount: 15000,
        fundedAmount: 15000,
        owedAmount: 0,
        priority: 4,
        kind: "single",
        purchases: [],
        closedPeriods: [],
      },
    ],
  },
};

const completedGoals = [
  {
    id: "goal-5",
    ledgerId: "ledger-2",
    name: "Concert tickets",
    targetAmount: 150,
    fundedAmount: 150,
    owedAmount: 0,
    priority: 1,
    kind: "single" as const,
    closedAt: "2026-02-20",
    closedPeriods: [],
    purchases: [{ id: "p1", amount: 150, date: "2026-02-20" }],
  },
  {
    id: "goal-6",
    ledgerId: "ledger-1",
    name: "Kitchen remodel",
    targetAmount: 8000,
    fundedAmount: 7400,
    owedAmount: 0,
    priority: 2,
    kind: "multi" as const,
    closedAt: "2026-03-14",
    closedPeriods: [],
    purchases: [
      { id: "p2", amount: 5200, date: "2026-01-10" },
      { id: "p3", amount: 2200, date: "2026-03-14" },
    ],
  },
];

export const CompletedGoals: Story = {
  args: {
    goals: completedGoals,
    ledgerNames,
    isLoading: false,
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("tab", {
        name: GOALS_LIST_COPY.completedTab(2),
      }),
    );
  },
};

/** `/goals?ledger=ledger-2`: only Travel Fund's goals, with a way back to all. */
export const FilteredByLedger: Story = {
  args: { ...MixedStates.args, ledgerFilter: "ledger-2" },
};
