import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DELETE_HOLDING_DIALOG_COPY } from "@/components/investments/DeleteHoldingDialog.copy";
import { DeleteHoldingDialogView } from "@/components/investments/DeleteHoldingDialogView";

const meta: Meta<typeof DeleteHoldingDialogView> = {
  component: DeleteHoldingDialogView,
  title: "Investments/DeleteHoldingDialog",
  args: {
    holdingName: "US Stocks (VTI)",
    onClose: () => undefined,
    onConfirm: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof DeleteHoldingDialogView>;

export const Default: Story = {};

export const Deleting: Story = {
  args: { isDeleting: true },
};

export const DeleteFailed: Story = {
  args: { deleteError: DELETE_HOLDING_DIALOG_COPY.deleteError },
};
