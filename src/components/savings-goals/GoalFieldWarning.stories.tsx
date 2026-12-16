import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GOAL_LEDGER_FIELD_COPY } from "@/components/savings-goals/copy";
import { GoalFieldWarning } from "@/components/savings-goals/GoalFieldWarning";

const meta: Meta<typeof GoalFieldWarning> = {
  component: GoalFieldWarning,
  title: "Savings Goals/GoalFieldWarning",
  args: { children: GOAL_LEDGER_FIELD_COPY.moveWarning },
};

export default meta;
type Story = StoryObj<typeof GoalFieldWarning>;

export const Default: Story = {};
