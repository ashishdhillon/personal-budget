import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { DeleteLedgerDialog } from "@/components/ledgers/DeleteLedgerDialog";

const meta: Meta<typeof DeleteLedgerDialog> = {
  component: DeleteLedgerDialog,
  title: "Ledgers/DeleteLedgerDialog",
  args: { onConfirm: fn(), onOpenChange: fn(), open: true },
};

export default meta;
type Story = StoryObj<typeof DeleteLedgerDialog>;

export const Open: Story = {};
