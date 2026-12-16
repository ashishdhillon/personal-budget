import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ExpenseFixedField } from "@/components/expenses/ExpenseFixedField";

const meta: Meta<typeof ExpenseFixedField> = {
  title: "Expenses/ExpenseFixedField",
  component: ExpenseFixedField,
};

export default meta;

type Story = StoryObj<typeof ExpenseFixedField>;

export const SameEveryMonth: Story = {
  args: { isFixed: true, onIsFixedChange: () => undefined },
};

export const Varies: Story = {
  args: { ...SameEveryMonth.args, isFixed: false },
};

export const ChargedToCard: Story = {
  args: { ...SameEveryMonth.args, isOnCard: true },
};
