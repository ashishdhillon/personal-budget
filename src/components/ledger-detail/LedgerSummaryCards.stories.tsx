import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerSummaryCards } from "@/components/ledger-detail/LedgerSummaryCards";
import { calendarDayOf } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

const now = new Date();

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    amount: 5000,
    // Last month, so it sets the starting balances.
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    date: calendarDayOf(new Date(now.getFullYear(), now.getMonth() - 1, 15)),
    description: "Paycheck",
    id: "tx-0",
    ledgerId: "ledger-1",
    order: "V",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

const firstOfThisMonth = calendarDayOf(
  new Date(now.getFullYear(), now.getMonth(), 1),
);

const meta: Meta<typeof LedgerSummaryCards> = {
  title: "Ledgers/LedgerSummaryCards",
  component: LedgerSummaryCards,
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3200,
      investmentBalance: 1800,
      cashCap: 5000,
    },
    transactions: [],
    showSplit: true,
  },
};

export default meta;
type Story = StoryObj<typeof LedgerSummaryCards>;

export const WithSplit: Story = {};

export const WithoutSplit: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3200,
      investmentBalance: 0,
    },
    showSplit: false,
  },
};

export const Loading: Story = {
  args: { isLoading: true },
};

export const Overspent: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: -25,
      investmentBalance: 0,
      cashCap: 5000,
    },
    transactions: [
      makeTransaction({
        amount: 25,
        date: firstOfThisMonth,
        description: "Coffee",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ],
  },
};

export const MonthWithBuy: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3200,
      investmentBalance: 3300,
      cashCap: 3200,
    },
    transactions: [
      makeTransaction(),
      makeTransaction({ amount: 1500, date: firstOfThisMonth, id: "tx-1" }),
    ],
  },
};

export const MonthWithSale: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 0,
      investmentBalance: 1500,
      cashCap: 3200,
    },
    transactions: [
      makeTransaction(),
      makeTransaction({
        amount: 3500,
        date: firstOfThisMonth,
        description: "Car repair",
        id: "tx-1",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ],
  },
};

export const MonthWithoutMovement: Story = {
  args: {
    ledger: {
      id: "ledger-1",
      name: "Everyday Spending",
      cashBalance: 3000,
      investmentBalance: 1800,
      cashCap: 3200,
    },
    transactions: [
      makeTransaction(),
      makeTransaction({
        amount: 200,
        date: firstOfThisMonth,
        description: "Groceries",
        id: "tx-1",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ],
  },
};
