import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const meta: Meta<typeof ReconcileBalanceInputsView> = {
  component: ReconcileBalanceInputsView,
  title: "Reconcile/ReconcileBalanceInputsView",
};

export default meta;
type Story = StoryObj<typeof ReconcileBalanceInputsView>;

const baseProps = {
  accountBalances: {},
  expenseAmounts: {},
  onAccountBalanceChange: () => undefined,
  onEditExpense: () => undefined,
  onExpenseAmountChange: () => undefined,
};

export const EmptyState: Story = {
  args: {
    ...baseProps,
    accounts: [],
    expenses: [],
  },
};

export const AccountsOnly: Story = {
  args: {
    ...baseProps,
    accounts: [
      {
        id: "1",
        name: "Pursue Checking",
        tier: ReconciliationAccountTier.ShortTerm,
      },
      {
        id: "2",
        name: "Alley Savings",
        tier: ReconciliationAccountTier.Reserve,
      },
      {
        id: "3",
        name: "Rearguard Brokerage",
        tier: ReconciliationAccountTier.Investment,
      },
    ],
    expenses: [],
  },
};

export const ExpensesOnly: Story = {
  args: {
    ...baseProps,
    accounts: [],
    expenses: [
      {
        id: "1",
        name: "Electric bill",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 120,
      },
      {
        id: "2",
        name: "Credit card",
        type: ReconciliationExpenseType.RunningBalance,
        typicalAmount: 850,
      },
    ],
  },
};

export const FullyPopulated: Story = {
  args: {
    ...baseProps,
    accounts: [
      {
        id: "1",
        name: "Pursue Checking",
        tier: ReconciliationAccountTier.ShortTerm,
      },
      {
        id: "2",
        name: "Alley Savings",
        tier: ReconciliationAccountTier.Reserve,
      },
    ],
    accountBalances: { "1": 4200, "2": 18500 },
    expenses: [
      {
        id: "1",
        name: "Electric bill",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 120,
      },
      {
        id: "2",
        name: "Credit card",
        type: ReconciliationExpenseType.RunningBalance,
        typicalAmount: 850,
      },
    ],
    expenseAmounts: { "1": 115, "2": 830 },
  },
};

export const SomeBillsEstimated: Story = {
  args: {
    ...FullyPopulated.args,
    expenseAmounts: { "1": 115 },
  },
};

export const FixedAndVaryingExpenses: Story = {
  args: {
    ...baseProps,
    accounts: [],
    expenses: [
      {
        id: "rent",
        isFixed: true,
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1900,
      },
      {
        id: "electric",
        name: "Electric bill",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 120,
      },
    ],
  },
};

export const FixedExpenseChangedSinceSaved: Story = {
  args: {
    ...FixedAndVaryingExpenses.args,
    expenseAmounts: { electric: 115, rent: 1800 },
    savedExpenseAmounts: { electric: 115, rent: 1800 },
  },
};

export const OnlyExpensesNotSetAside: Story = {
  args: {
    ...baseProps,
    accounts: [],
    expenses: [
      {
        id: "1",
        name: "Streaming",
        type: ReconciliationExpenseType.NotSetAside,
        typicalAmount: 15,
      },
    ],
  },
};
