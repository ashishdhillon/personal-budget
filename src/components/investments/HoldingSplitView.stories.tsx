import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { HoldingSplitView } from "@/components/investments/HoldingSplitView";
import { makeHoldingSplitRow } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof HoldingSplitView> = {
  component: HoldingSplitView,
  title: "Investments/HoldingSplitView",
};

export default meta;
type Story = StoryObj<typeof HoldingSplitView>;

export const WithBuy: Story = {
  args: {
    rows: [
      makeHoldingSplitRow({ amount: 240 }),
      makeHoldingSplitRow({
        accountId: "acct-bonds",
        accountName: "Bonds (BND)",
        amount: 90,
      }),
    ],
  },
};

export const DeletedHolding: Story = {
  args: { rows: [makeHoldingSplitRow({ accountName: undefined })] },
};

export const NoBuy: Story = {
  args: { rows: [] },
};

export const NoTargets: Story = {
  args: { isBuy: true, rows: [] },
};

export const NotSaved: Story = {
  args: { rows: undefined },
};
