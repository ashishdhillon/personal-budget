import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AdvancedTargetFloat } from "@/components/accounts/AdvancedTargetFloat";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";

const meta: Meta<typeof AdvancedTargetFloat> = {
  component: AdvancedTargetFloat,
  title: "Accounts/AdvancedTargetFloat",
  args: {
    error: undefined,
    id: "float",
    onChange: () => undefined,
    value: "",
  },
};

export default meta;
type Story = StoryObj<typeof AdvancedTargetFloat>;

export const Collapsed: Story = {};

export const WithValue: Story = { args: { value: "750" } };

export const WithError: Story = {
  args: { error: TARGET_FLOAT_FIELD_COPY.invalidError, value: "-5" },
};
