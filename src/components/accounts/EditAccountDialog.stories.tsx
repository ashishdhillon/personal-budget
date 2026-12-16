import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EditAccountDialogView } from "@/components/accounts/EditAccountDialogView";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const meta: Meta<typeof EditAccountDialogView> = {
  component: EditAccountDialogView,
  title: "Accounts/EditAccountDialog",
};

export default meta;
type Story = StoryObj<typeof EditAccountDialogView>;

const baseProps = {
  isSubmitting: false,
  name: "Pursue Checking",
  nameError: undefined,
  onNameChange: () => undefined,
  onOpenChange: () => undefined,
  onSubmit: () => undefined,
  onTargetFloatChange: () => undefined,
  onTierChange: () => undefined,
  open: true,
  savedTier: ReconciliationAccountTier.ShortTerm,
  submitError: undefined,
  targetFloat: "2000",
  targetFloatError: undefined,
};

export const CashAccount: Story = {
  args: {
    ...baseProps,
    tier: ReconciliationAccountTier.ShortTerm,
  },
};

export const LongTermAccount: Story = {
  args: {
    ...baseProps,
    name: "Money Market",
    savedTier: ReconciliationAccountTier.LongTerm,
    targetFloat: "",
    tier: ReconciliationAccountTier.LongTerm,
  },
};

export const LongTermAccountWithFloat: Story = {
  args: { ...LongTermAccount.args, targetFloat: "750" },
};

export const InvestmentAccount: Story = {
  args: {
    ...baseProps,
    savedTier: ReconciliationAccountTier.Investment,
    tier: ReconciliationAccountTier.Investment,
    targetFloat: "",
  },
};

export const WithValidationErrors: Story = {
  args: {
    ...baseProps,
    tier: ReconciliationAccountTier.ShortTerm,
    nameError: "Name is required.",
    targetFloatError: TARGET_FLOAT_FIELD_COPY.requiredError,
  },
};

export const Saving: Story = {
  args: {
    ...baseProps,
    tier: ReconciliationAccountTier.ShortTerm,
    isSubmitting: true,
  },
};
