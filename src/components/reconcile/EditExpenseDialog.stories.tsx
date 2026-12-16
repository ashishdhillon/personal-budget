import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EditExpenseDialogView } from "@/components/reconcile/EditExpenseDialogView";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const meta: Meta<typeof EditExpenseDialogView> = {
  component: EditExpenseDialogView,
  title: "Reconcile/EditExpenseDialog",
};

export default meta;
type Story = StoryObj<typeof EditExpenseDialogView>;

const baseProps = {
  cardId: undefined,
  cards: [{ id: "rewards", name: "Rewards Card" }],
  expense: undefined,
  onCardIdChange: () => undefined,
  isFixed: false,
  isSubmitting: false,
  onIsFixedChange: () => undefined,
  name: "Electric bill",
  nameError: undefined,
  onNameChange: () => undefined,
  onOpenChange: () => undefined,
  onSubmit: () => undefined,
  onTypicalAmountChange: () => undefined,
  open: true,
  submitError: undefined,
  typicalAmount: "120",
  typicalAmountError: undefined,
};

export const NotCharged: Story = { args: baseProps };

export const SameEveryMonth: Story = {
  args: { ...baseProps, isFixed: true, name: "Rent", typicalAmount: "1800" },
};

export const ChargedToCard: Story = {
  args: { ...baseProps, cardId: "rewards" },
};

export const ReplacesOlderSetting: Story = {
  args: {
    ...baseProps,
    expense: {
      id: "e1",
      name: "Electric bill",
      type: ReconciliationExpenseType.RunningBalance,
      typicalAmount: 120,
    },
  },
};

export const WithValidationErrors: Story = {
  args: {
    ...baseProps,
    nameError: "Name is required.",
    typicalAmountError: "Monthly amount must be a positive number.",
  },
};

export const Saving: Story = {
  args: {
    ...baseProps,
    isSubmitting: true,
  },
};
