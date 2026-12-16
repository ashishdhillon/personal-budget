import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TestUserUnavailable } from "@/components/test-user/TestUserUnavailable";

const meta: Meta<typeof TestUserUnavailable> = {
  component: TestUserUnavailable,
  title: "TestUser/TestUserUnavailable",
};

export default meta;

type Story = StoryObj<typeof TestUserUnavailable>;

export const NotTestHost: Story = { args: { reason: "not-test-host" } };

export const NotStaging: Story = { args: { reason: "not-staging" } };
