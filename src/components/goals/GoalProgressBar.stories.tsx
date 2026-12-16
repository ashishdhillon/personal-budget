import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalProgressBar } from "@/components/goals/GoalProgressBar";

const meta: Meta<typeof GoalProgressBar> = {
  component: GoalProgressBar,
  title: "Goals/GoalProgressBar",
};

export default meta;
type Story = StoryObj<typeof GoalProgressBar>;

export const Unfunded: Story = {
  args: {
    fundedAmount: 0,
    spentAmount: 0,
    targetAmount: 10000,
  },
};

export const PartiallyFunded: Story = {
  args: {
    fundedAmount: 3500,
    spentAmount: 0,
    targetAmount: 10000,
  },
};

export const MostlyFunded: Story = {
  args: {
    fundedAmount: 9200,
    spentAmount: 0,
    targetAmount: 10000,
  },
};

export const FullyFunded: Story = {
  args: {
    fundedAmount: 10000,
    spentAmount: 0,
    targetAmount: 10000,
  },
};

export const OverFunded: Story = {
  args: {
    fundedAmount: 10500,
    spentAmount: 0,
    targetAmount: 10000,
  },
};

export const NoTarget: Story = {
  args: {
    fundedAmount: 0,
    spentAmount: 0,
    targetAmount: 0,
  },
};

export const PartlySpent: Story = {
  args: {
    fundedAmount: 1200,
    spentAmount: 725.5,
    targetAmount: 3000,
  },
};

export const FullySpent: Story = {
  args: {
    fundedAmount: 3000,
    spentAmount: 3000,
    targetAmount: 3000,
  },
};

export const TargetAboveCashCap: Story = {
  args: {
    cashCap: 500,
    fundedAmount: 800,
    spentAmount: 0,
    targetAmount: 1200,
  },
};
