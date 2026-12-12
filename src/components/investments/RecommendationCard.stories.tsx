import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { RecommendationCard } from "./RecommendationCard";

const meta: Meta<typeof RecommendationCard> = {
  component: RecommendationCard,
  title: "Investments/RecommendationCard",
};

export default meta;
type Story = StoryObj<typeof RecommendationCard>;

export const Buy: Story = {
  args: { buysTotal: 450, recommendedAmount: 330, sellsTotal: 120 },
};

export const Sell: Story = {
  args: { buysTotal: 0, recommendedAmount: -240, sellsTotal: 240 },
};

export const Hold: Story = {
  args: { buysTotal: 0, recommendedAmount: 0, sellsTotal: 0 },
};

export const MarginPending: Story = {
  args: {
    buysTotal: 450,
    marginPending: true,
    recommendedAmount: 330,
    sellsTotal: 120,
  },
};
