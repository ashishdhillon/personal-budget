import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AccountsView } from "@/components/accounts/AccountsView";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const meta: Meta<typeof AccountsView> = {
  component: AccountsView,
  title: "Accounts/AccountsView",
  args: {
    accounts: [],
    onAddAccount: () => undefined,
    onDeleteAccount: () => undefined,
    onEditAccount: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof AccountsView>;

export const Empty: Story = {};

export const Populated: Story = {
  args: {
    accounts: [
      {
        id: "1",
        name: "Pursue Checking",
        targetFloat: 2000,
        tier: ReconciliationAccountTier.ShortTerm,
      },
      {
        id: "2",
        name: "Alley Savings",
        targetFloat: 5000,
        tier: ReconciliationAccountTier.Reserve,
      },
      {
        id: "3",
        name: "Rearguard Money Market",
        tier: ReconciliationAccountTier.LongTerm,
      },
      {
        id: "4",
        name: "Employer 401k",
        tier: ReconciliationAccountTier.Investment,
      },
    ],
  },
};

export const Loading: Story = {
  args: { isLoading: true },
};

export const LoadError: Story = {
  args: { hasError: true },
};
