import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MissingInputsCard } from "@/components/investments/MissingInputsCard";

const meta: Meta<typeof MissingInputsCard> = {
  component: MissingInputsCard,
  title: "Investments/MissingInputsCard",
};

export default meta;
type Story = StoryObj<typeof MissingInputsCard>;

export const Balances: Story = {
  args: { buysTotal: 450, missing: "balances", sellsTotal: 120 },
};

export const CashAccounts: Story = {
  args: { buysTotal: 450, missing: "cashAccounts", sellsTotal: 120 },
};

export const Holdings: Story = {
  args: { buysTotal: 450, missing: "holdings", sellsTotal: 120 },
};
