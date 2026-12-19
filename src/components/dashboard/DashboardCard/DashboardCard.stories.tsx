import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DashboardCard } from "@/components/dashboard/DashboardCard";

const meta: Meta<typeof DashboardCard> = {
  args: { href: "/ledgers", status: "ready", title: "Ledgers" },
  component: DashboardCard,
  title: "Dashboard/DashboardCard",
};

export default meta;
type Story = StoryObj<typeof DashboardCard>;

export const Ready: Story = {
  args: { detail: "3 active", figure: "$12,480.00" },
};

export const Empty: Story = {
  args: { detail: "No ledgers yet" },
};

export const OutOfDate: Story = {
  args: { detail: "3 active", figure: "$12,480.00", isOutOfDate: true },
};

export const Loading: Story = {
  args: { status: "loading" },
};

export const LoadFailed: Story = {
  args: { status: "error" },
};
