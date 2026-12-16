import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DeleteCreditCardDialog } from "@/components/credit-cards/DeleteCreditCardDialog";
import { DELETE_CREDIT_CARD_DIALOG_COPY } from "@/components/credit-cards/DeleteCreditCardDialog.copy";

const meta: Meta<typeof DeleteCreditCardDialog> = {
  title: "CreditCards/DeleteCreditCardDialog",
  component: DeleteCreditCardDialog,
  args: {
    cardName: "Rewards Card",
    chargedExpenseNames: [],
    deleteError: undefined,
    isDeleting: false,
    onConfirm: () => undefined,
    onOpenChange: () => undefined,
    open: true,
  },
};

export default meta;

type Story = StoryObj<typeof DeleteCreditCardDialog>;

export const NoExpenses: Story = {};

export const WithExpenses: Story = {
  args: { chargedExpenseNames: ["Streaming", "Gym"] },
};

export const ExpensesUnknown: Story = {
  args: { chargedExpenseNames: undefined },
};

export const Deleting: Story = { args: { isDeleting: true } };

export const DeleteFailed: Story = {
  args: { deleteError: DELETE_CREDIT_CARD_DIALOG_COPY.deleteError },
};
