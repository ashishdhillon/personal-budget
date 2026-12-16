import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileSaveStatusView } from "@/components/reconcile/ReconcileSaveStatusView";

const meta: Meta<typeof ReconcileSaveStatusView> = {
  component: ReconcileSaveStatusView,
  title: "Reconcile/ReconcileSaveStatusView",
};

export default meta;
type Story = StoryObj<typeof ReconcileSaveStatusView>;

export const NothingEntered: Story = {
  args: { status: "idle" },
};

export const LastUpdated: Story = {
  args: { status: "saved", updatedAt: new Date("2026-12-10T18:00:00.000Z") },
};
