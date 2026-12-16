import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoogleSignIn } from "@/components/auth/GoogleSignIn";

const meta: Meta<typeof GoogleSignIn> = {
  component: GoogleSignIn,
  title: "Auth/GoogleSignIn",
  args: {
    onGoogleSignIn: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof GoogleSignIn>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};
