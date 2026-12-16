import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileDiscardChangesDialogView } from "@/components/reconcile/ReconcileDiscardChangesDialogView";

const meta: Meta<typeof ReconcileDiscardChangesDialogView> = {
  title: "Reconcile/ReconcileDiscardChangesDialogView",
  component: ReconcileDiscardChangesDialogView,
  args: {
    month: "2026-05",
    onDiscard: () => undefined,
    onStay: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof ReconcileDiscardChangesDialogView>;

export const Open: Story = { args: { open: true } };
