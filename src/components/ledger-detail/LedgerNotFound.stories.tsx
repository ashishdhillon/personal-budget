import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LedgerNotFound } from "@/components/ledger-detail/LedgerNotFound";

const meta: Meta<typeof LedgerNotFound> = {
  title: "Ledgers/LedgerNotFound",
  component: LedgerNotFound,
};

export default meta;
type Story = StoryObj<typeof LedgerNotFound>;

export const Default: Story = {};
