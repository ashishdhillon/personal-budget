import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";

const meta: Meta<typeof GoalCashCapWarning> = {
  component: GoalCashCapWarning,
  title: "Goals/GoalCashCapWarning",
};

export default meta;
type Story = StoryObj<typeof GoalCashCapWarning>;

export const Default: Story = {
  args: { cashCap: 500 },
};
