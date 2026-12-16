import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { OverspentLabel } from "@/components/ledgers/OverspentLabel";

const meta: Meta<typeof OverspentLabel> = {
  component: OverspentLabel,
  title: "Ledgers/OverspentLabel",
};

export default meta;
type Story = StoryObj<typeof OverspentLabel>;

export const Default: Story = {};
