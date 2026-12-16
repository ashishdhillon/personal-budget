import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TargetFloatField } from "@/components/accounts/TargetFloatField";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";

const meta: Meta<typeof TargetFloatField> = {
  component: TargetFloatField,
  title: "Accounts/TargetFloatField",
  args: {
    error: undefined,
    id: "float",
    onChange: () => undefined,
    value: "2000",
  },
};

export default meta;
type Story = StoryObj<typeof TargetFloatField>;

export const Filled: Story = {};

export const WithHint: Story = {
  args: { hint: TARGET_FLOAT_FIELD_COPY.advancedHint },
};

export const WithError: Story = {
  args: { error: TARGET_FLOAT_FIELD_COPY.requiredError, value: "" },
};
