import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TestUserSignInView } from "@/components/test-user/TestUserSignInView";

const meta: Meta<typeof TestUserSignInView> = {
  component: TestUserSignInView,
  title: "TestUser/TestUserSignIn",
  args: {
    name: "walkthrough-1",
    onStart: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof TestUserSignInView>;

export const Default: Story = {};

export const Pending: Story = { args: { isPending: true } };

export const WithError: Story = { args: { hasError: true } };
