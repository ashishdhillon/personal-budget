import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Posture } from "@/lib/firebase/schema/investments";

import { PostureCard } from "./PostureCard";

const meta: Meta<typeof PostureCard> = {
  component: PostureCard,
  title: "Investments/PostureCard",
};

export default meta;
type Story = StoryObj<typeof PostureCard>;

export const Conservative: Story = {
  args: { posture: Posture.Conservative },
};

export const Balanced: Story = {
  args: { posture: Posture.Balanced },
};

export const Aggressive: Story = {
  args: { posture: Posture.Aggressive },
};

export const WithMargin: Story = {
  args: { margin: 420, posture: Posture.Balanced },
};
