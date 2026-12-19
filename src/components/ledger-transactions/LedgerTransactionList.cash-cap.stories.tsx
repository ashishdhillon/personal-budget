import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { LedgerTransactionListView } from "@/components/ledger-transactions/LedgerTransactionList";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";

function makeDeposit(
  id: string,
  date: string,
  amount: number,
  description: string,
): BudgetLedgerTransaction {
  return {
    id,
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date,
    amount,
    description,
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

/** The transaction history with its cash cap changes, one row each. */
const meta: Meta<typeof LedgerTransactionListView> = {
  component: LedgerTransactionListView,
  title: "Ledgers/LedgerTransactionList/Cash Cap Changes",
  args: {
    ledgerName: "Car Maintenance",
    isLoading: false,
    onAddExpense: () => undefined,
    onDeleteTransaction: () => undefined,
    transactions: [
      makeDeposit("tx-1", "2026-01-15", 300, "January savings"),
      makeDeposit("tx-2", "2026-02-01", 120, "February savings"),
      makeDeposit("tx-3", "2026-03-01", 120, "March savings"),
    ],
  },
};

export default meta;
type Story = StoryObj<typeof LedgerTransactionListView>;

/** A raised cap, on a day with a deposit: the change sits below that day. */
export const CapChanged: Story = {
  args: {
    cashCapChanges: [
      {
        day: "2026-02-01",
        kind: "changed",
        cashCap: 2000,
        previousCashCap: 250,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(
        LEDGER_TRANSACTION_LIST_COPY.cashCapChanged("$2,000.00"),
      ),
    ).toBeVisible();
  },
};

/** A cap added between deposits, and later removed. */
export const CapSetAndRemoved: Story = {
  args: {
    cashCapChanges: [
      { day: "2026-01-20", kind: "set", cashCap: 400 },
      { day: "2026-03-10", kind: "removed", previousCashCap: 400 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(LEDGER_TRANSACTION_LIST_COPY.cashCapSet("$400.00")),
    ).toBeVisible();
    await expect(
      canvas.getByText(LEDGER_TRANSACTION_LIST_COPY.cashCapRemoved),
    ).toBeVisible();
  },
};

/** In a narrow column the change row still spans the scrolling table. */
export const Narrow: Story = {
  ...CapChanged,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};
