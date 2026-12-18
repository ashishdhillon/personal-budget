import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Bar } from "./bar";

const meta: Meta<typeof Bar> = {
  component: Bar,
  title: "UI/Bar",
};

export default meta;
type Story = StoryObj<typeof Bar>;

export const Default: Story = {
  args: { value: 60 },
};

export const WithMarker: Story = {
  args: { marker: 60, value: 72.5 },
};

export const MarkerOverEmptyTrack: Story = {
  args: { marker: 60, value: 35 },
};

export const Overspent: Story = {
  args: { overspent: 58.5, value: 41.5 },
};

export const Owed: Story = {
  args: { owed: 30, value: 40 },
};

export const OwedAndOverspent: Story = {
  args: { overspent: 33.3, owed: 40, value: 26.7 },
};
