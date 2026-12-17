import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcilePastMonthHintView } from "@/components/reconcile/ReconcilePastMonthHintView";

const meta: Meta<typeof ReconcilePastMonthHintView> = {
  component: ReconcilePastMonthHintView,
  title: "Reconcile/ReconcilePastMonthHintView",
};

export default meta;
type Story = StoryObj<typeof ReconcilePastMonthHintView>;

export const Default: Story = { args: { amount: 642.18 } };
