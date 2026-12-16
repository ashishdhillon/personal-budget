import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { HOLDING_DIALOG_COPY } from "@/components/investments/HoldingDialog.copy";
import { HoldingDialogView } from "@/components/investments/HoldingDialogView";

const meta: Meta<typeof HoldingDialogView> = {
  component: HoldingDialogView,
  title: "Investments/HoldingDialog",
  args: {
    name: "US Stocks (VTI)",
    onClose: () => undefined,
    onNameChange: () => undefined,
    onSubmit: () => undefined,
    onTargetPercentChange: () => undefined,
    targetPercent: "60",
    title: HOLDING_DIALOG_COPY.editTitle,
  },
};

export default meta;
type Story = StoryObj<typeof HoldingDialogView>;

export const Add: Story = {
  args: { name: "", targetPercent: "", title: HOLDING_DIALOG_COPY.addTitle },
};

export const Edit: Story = {};

export const WithValidationErrors: Story = {
  args: {
    name: "",
    nameError: HOLDING_DIALOG_COPY.nameRequiredError,
    targetPercent: "120",
    targetPercentError: HOLDING_DIALOG_COPY.targetPercentInvalidError,
  },
};

export const Saving: Story = {
  args: { isSubmitting: true },
};

export const SaveFailed: Story = {
  args: { submitError: HOLDING_DIALOG_COPY.submitError },
};
