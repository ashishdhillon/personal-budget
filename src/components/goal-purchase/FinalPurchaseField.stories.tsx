import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { FinalPurchaseField } from "./FinalPurchaseField";

const meta: Meta<typeof FinalPurchaseField> = {
  title: "GoalPurchase/FinalPurchaseField",
  component: FinalPurchaseField,
  args: { checked: false, onCheckedChange: fn() },
};

export default meta;
type Story = StoryObj<typeof FinalPurchaseField>;

export const Partial: Story = {};

export const Final: Story = { args: { checked: true } };
