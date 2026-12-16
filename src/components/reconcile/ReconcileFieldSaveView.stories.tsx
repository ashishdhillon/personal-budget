import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ReconcileFieldSaveView } from "@/components/reconcile/ReconcileFieldSaveView";
import { RECONCILE_FIELD_SAVE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFieldSaveView.copy";

const meta: Meta<typeof ReconcileFieldSaveView> = {
  args: { id: "field-save", label: "Checking", onRetry: fn() },
  component: ReconcileFieldSaveView,
  // Hold the marks still, so the "Saved" mark doesn't fade from the screenshot.
  decorators: [
    (Story) => (
      <div className="[&_*]:[animation-play-state:paused]">
        <Story />
      </div>
    ),
  ],
  title: "Reconcile/ReconcileFieldSaveView",
};

export default meta;
type Story = StoryObj<typeof ReconcileFieldSaveView>;

export const Idle: Story = {
  args: {},
};

export const Pending: Story = {
  args: { save: { edit: 1, state: "pending" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", { name: COPY.pending }),
    ).toBeVisible();
  },
};

export const Saving: Story = {
  args: { save: { edit: 1, state: "saving" } },
};

export const Saved: Story = {
  args: { save: { edit: 1, state: "saved" } },
};

export const Failed: Story = {
  args: { save: { edit: 1, state: "failed" } },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: COPY.retry("Checking"),
      }),
    );
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};
