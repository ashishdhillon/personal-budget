import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileMonthPickerView } from "@/components/reconcile/ReconcileMonthPickerView";

const meta: Meta<typeof ReconcileMonthPickerView> = {
  title: "Reconcile/ReconcileMonthPickerView",
  component: ReconcileMonthPickerView,
  args: { month: "2026-05", onMonthChange: () => undefined },
};

export default meta;

type Story = StoryObj<typeof ReconcileMonthPickerView>;

export const Enabled: Story = {};

export const Disabled: Story = { args: { disabled: true } };

/** Changing month asks first. */
export const UnsavedChanges: Story = { args: { hasUnsavedChanges: true } };
