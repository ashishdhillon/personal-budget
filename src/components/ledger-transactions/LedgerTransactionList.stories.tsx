import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

const meta: Meta<typeof LedgerTransactionListView> = {
  component: LedgerTransactionListView,
  title: "Ledgers/LedgerTransactionList",
  args: {
    ledgerName: "Everyday Spending",
    onAddExpense: () => undefined,
    onDeleteTransaction: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof LedgerTransactionListView>;

export const Empty: Story = {
  args: {
    transactions: [],
    isLoading: false,
  },
};

export const Loading: Story = {
  args: {
    transactions: [],
    isLoading: true,
  },
};

export const Populated: Story = {
  args: {
    isLoading: false,
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-01-01",
        amount: 2500,
        description: "January paycheck",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-01-05",
        amount: 120.5,
        description: "Grocery run",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-3",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-01-10",
        amount: 850,
        description: "Rent",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-4",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-01-15",
        amount: 200,
        description: "Side project income",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
        order: "V",
      },
    ],
  },
};

export const Overspent: Story = {
  args: {
    isLoading: false,
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-01-05",
        amount: 25,
        description: "Groceries",
        createdAt: new Date("2024-01-05T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-01-06",
        amount: 100,
        description: "Paycheck",
        createdAt: new Date("2024-01-06T12:00:00.000Z"),
        order: "V",
      },
    ],
  },
};

/**
 * An expense larger than the balance and a same-day deposit that covers it:
 * the expense's row shows the passing negative total.
 */
export const SameDay: Story = {
  args: {
    isLoading: false,
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2026-12-01",
        amount: 1000,
        description: "Paycheck",
        createdAt: new Date("2026-12-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2026-12-02",
        amount: 1200,
        description: "Emergency repair",
        createdAt: new Date("2026-12-02T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-3",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2026-12-02",
        amount: 1200,
        description: "Cover the repair",
        createdAt: new Date("2026-12-02T12:05:00.000Z"),
        order: "l",
      },
    ],
  },
};

/** How many lines an element's text is laid out on. */
function lineCount(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set(
    Array.from(range.getClientRects(), (rect) => Math.round(rect.top)),
  ).size;
}

/** A phone-width column: amounts and dates stay on one line. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    isLoading: false,
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2026-12-13",
        amount: 1500,
        description: "Transmission repair at the dealership",
        createdAt: new Date("2026-12-13T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2026-12-14",
        amount: 250,
        description: "Paycheck",
        createdAt: new Date("2026-12-14T12:00:00.000Z"),
        order: "V",
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const cells = Array.from(
      canvasElement.querySelectorAll("tbody tr td:nth-child(-n+5)"),
    ).filter((_cell, index) => index % 5 !== 2);
    await expect(cells.map(lineCount)).toEqual(cells.map(() => 1));
  },
};

export const WithGoalPurchase: Story = {
  args: {
    isLoading: false,
    goalNames: { vacation: "Vacation" },
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-01-01",
        amount: 2500,
        description: "January paycheck",
        createdAt: new Date("2024-01-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-01-05",
        amount: 400,
        description: "Airfare",
        goalId: "vacation",
        createdAt: new Date("2024-01-05T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-3",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-01-10",
        amount: 120.5,
        description: "Grocery run",
        createdAt: new Date("2024-01-10T12:00:00.000Z"),
        order: "V",
      },
    ],
  },
};

export const WithGoalTransfer: Story = {
  args: {
    isLoading: false,
    goalNames: { roof: "Roof" },
    transactions: [
      {
        id: "tx-1",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Deposit,
        date: "2024-01-01",
        amount: 2500,
        description: "January paycheck",
        createdAt: new Date("2024-01-01T12:00:00.000Z"),
        order: "V",
      },
      {
        id: "tx-2",
        ledgerId: "ledger-1",
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-02-01",
        amount: 600,
        description: "Funding for Bike, moved to another ledger",
        goalId: "bike-old",
        transferId: "bike-old",
        createdAt: new Date("2024-02-01T12:00:00.000Z"),
        order: "V",
      },
    ],
  },
};
