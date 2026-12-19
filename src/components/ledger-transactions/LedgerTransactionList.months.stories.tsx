import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

function makeTransaction(
  id: string,
  date: string,
  type: BudgetLedgerTransactionType,
  amount: number,
  description: string,
): BudgetLedgerTransaction {
  return {
    id,
    ledgerId: "ledger-1",
    type,
    date,
    amount,
    description,
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

const { Deposit, Expense } = BudgetLedgerTransactionType;

/** The history grouped by month, newest first, a few months at a time. */
const meta: Meta<typeof LedgerTransactionListView> = {
  component: LedgerTransactionListView,
  title: "Ledgers/LedgerTransactionList/Months",
  args: {
    ledgerName: "Car Maintenance",
    isLoading: false,
    onAddExpense: () => undefined,
    onDeleteTransaction: () => undefined,
    cashCapChanges: [{ day: "2026-03-01", kind: "set", cashCap: 500 }],
    transactions: [
      makeTransaction("tx-1", "2026-01-15", Deposit, 300, "January savings"),
      makeTransaction("tx-2", "2026-02-15", Deposit, 300, "February savings"),
      makeTransaction("tx-3", "2026-03-15", Deposit, 300, "March savings"),
      makeTransaction("tx-4", "2026-03-20", Expense, 180, "Oil change"),
      makeTransaction("tx-5", "2026-04-15", Deposit, 300, "April savings"),
      makeTransaction("tx-6", "2026-05-15", Deposit, 300, "May savings"),
      makeTransaction("tx-7", "2026-05-28", Expense, 640, "New tires"),
    ],
  },
};

export default meta;
type Story = StoryObj<typeof LedgerTransactionListView>;

/** The three most recent months, with a control for earlier ones. */
export const RecentMonths: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("May 2026")).toBeDefined();
    await expect(canvas.queryByText("January 2026")).toBeNull();
  },
};

/** Every month, after "Show earlier months". */
export const AllMonths: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", {
        name: LEDGER_TRANSACTION_LIST_COPY.showEarlierMonthsButton,
      }),
    );
    await expect(canvas.getByText("January 2026")).toBeDefined();
  },
};
