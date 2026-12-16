import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SetupSummaryRow } from "@/components/accounts/SetupSummaryRow";

const meta: Meta<typeof SetupSummaryRow> = {
  component: SetupSummaryRow,
  title: "Accounts/SetupSummaryRow",
};

export default meta;
type Story = StoryObj<typeof SetupSummaryRow>;

export const AccountsEmpty: Story = {
  args: {
    label: "Accounts",
    count: 0,
  },
};

export const AccountsPopulated: Story = {
  args: {
    label: "Accounts",
    count: 4,
    sublabel: "2 Short-term · 1 Reserve · 1 Long-term",
  },
};
