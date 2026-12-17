import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  CurrencyInput,
  type CurrencyInputProps,
} from "@/components/currency-input/CurrencyInput";

// Keeps the typed amount, so a story behaves like a real form field. Storybook's
// `useArgs` would do this, but its updates don't re-render under the Vitest
// story runner, so the play function couldn't check the result.
function StatefulCurrencyInput({
  amount: initialAmount,
  onAmountChange,
  ...props
}: CurrencyInputProps) {
  const [amount, setAmount] = useState(initialAmount);
  return (
    <CurrencyInput
      {...props}
      amount={amount}
      onAmountChange={(next) => {
        setAmount(next);
        onAmountChange(next);
      }}
    />
  );
}

const meta: Meta<typeof CurrencyInput> = {
  args: {
    amount: undefined,
    "aria-label": "Amount",
    className: "w-36 text-right",
    onAmountChange: fn(),
  },
  component: CurrencyInput,
  render: (args) => <StatefulCurrencyInput {...args} />,
  title: "Shared/CurrencyInput",
};

export default meta;
type Story = StoryObj<typeof CurrencyInput>;

export const Empty: Story = {};

export const Typed: Story = { args: { amount: 1250.75 } };

export const LargeAmount: Story = { args: { amount: 1234567.8 } };

export const Estimated: Story = { args: { placeholderAmount: 1650 } };

export const Negative: Story = { args: { amount: -50 } };

/** Commas drop away while the field is focused and return when it blurs. */
export const FocusedEditing: Story = {
  args: { amount: 1250.75 },
  play: async ({ canvasElement }) => {
    const input =
      within(canvasElement).getByLabelText<HTMLInputElement>("Amount");
    await userEvent.click(input);
    await expect(input.value).toBe("1250.75");
    await userEvent.clear(input);
    await userEvent.type(input, "98765.4");
    await userEvent.tab();
    await expect(input.value).toBe("98,765.40");
  },
};
