import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { showSaveFailureToast } from "@/components/reconcile/save-failure-toast";
import { Toaster } from "@/components/ui/sonner";

const meta: Meta<typeof Toaster> = {
  component: Toaster,
  title: "Reconcile/SaveFailureToast",
};

export default meta;
type Story = StoryObj<typeof Toaster>;

export const OneMonth: Story = {
  play: () => {
    showSaveFailureToast("2026-03", () => undefined);
  },
};

export const TwoMonths: Story = {
  play: () => {
    showSaveFailureToast("2026-02", () => undefined);
    showSaveFailureToast("2026-03", () => undefined);
  },
};
