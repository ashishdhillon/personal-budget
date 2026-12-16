import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SaveDotRing } from "@/components/reconcile/SaveDotRing";

const meta: Meta<typeof SaveDotRing> = {
  args: { label: "Not saved yet" },
  component: SaveDotRing,
  decorators: [
    (Story) => (
      <span className="text-muted-foreground">
        <Story />
      </span>
    ),
  ],
  title: "Reconcile/SaveDotRing",
};

export default meta;
type Story = StoryObj<typeof SaveDotRing>;

export const Pulse: Story = {
  args: { motion: "pulse" },
};

export const Chase: Story = {
  args: { label: "Saving", motion: "chase" },
};
