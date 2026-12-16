import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { PurchaseAmountField } from "@/components/goal-purchase/PurchaseAmountField";

const meta: Meta<typeof PurchaseAmountField> = {
  args: { availableCash: 1100, onChange: fn() },
  component: PurchaseAmountField,
  title: "GoalPurchase/PurchaseAmountField",
};

export default meta;
type Story = StoryObj<typeof PurchaseAmountField>;

export const WithinCash: Story = { args: { value: "400" } };

export const MoreThanCash: Story = { args: { value: "2600" } };

export const Invalid: Story = {
  args: { error: GOAL_PURCHASE_FORM_COPY.amountError, value: "" },
};
