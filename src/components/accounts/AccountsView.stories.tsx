import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

import { AccountsView } from "./AccountsView";

const meta: Meta<typeof AccountsView> = {
  component: AccountsView,
  title: "Accounts/AccountsView",
};

export default meta;
type Story = StoryObj<typeof AccountsView>;

export const Empty: Story = {
  args: {
    accounts: [],
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onAddAccount: () => {},
  },
};

export const Populated: Story = {
  args: {
    accounts: [
      {
        id: "1",
        name: "Chase Checking",
        targetFloat: 2000,
        tier: ReconciliationAccountTier.ShortTerm,
      },
      {
        id: "2",
        name: "Ally Savings",
        targetFloat: 5000,
        tier: ReconciliationAccountTier.Reserve,
      },
      {
        id: "3",
        name: "Vanguard Money Market",
        tier: ReconciliationAccountTier.LongTerm,
      },
      {
        id: "4",
        name: "Fidelity 401k",
        tier: ReconciliationAccountTier.Investment,
      },
    ],
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onAddAccount: () => {},
  },
};

export const Loading: Story = {
  args: { ...Empty.args, isLoading: true },
};

export const LoadError: Story = {
  args: { ...Empty.args, hasError: true },
};
