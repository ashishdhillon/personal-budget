import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { CREDIT_CARD_DIALOG_COPY } from "@/components/credit-cards/CreditCardDialog.copy";
import { CreditCardDialogView } from "@/components/credit-cards/CreditCardDialogView";

const meta: Meta<typeof CreditCardDialogView> = {
  title: "CreditCards/CreditCardDialog",
  component: CreditCardDialogView,
  args: {
    name: "",
    nameError: undefined,
    onNameChange: () => undefined,
    onOpenChange: () => undefined,
    onSubmit: () => undefined,
    open: true,
    submitError: undefined,
  },
};

export default meta;

type Story = StoryObj<typeof CreditCardDialogView>;

export const Add: Story = {};

export const Edit: Story = { args: { isEditing: true, name: "Rewards Card" } };

export const NameRequired: Story = {
  args: { nameError: CREDIT_CARD_DIALOG_COPY.nameRequiredError },
};

export const Submitting: Story = {
  args: { isSubmitting: true, name: "Rewards Card" },
};

export const SubmitFailed: Story = {
  args: {
    name: "Rewards Card",
    submitError: CREDIT_CARD_DIALOG_COPY.submitError,
  },
};
