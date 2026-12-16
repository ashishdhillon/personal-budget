import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { RecommendationCard } from "@/components/investments/RecommendationCard";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeTradeBreakdown } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof RecommendationCard> = {
  component: RecommendationCard,
  title: "Investments/RecommendationCard",
};

export default meta;
type Story = StoryObj<typeof RecommendationCard>;

export const Buy: Story = {
  args: {
    buysTotal: 450,
    recommendedAmount: 330,
    sellsTotal: 120,
    trade: makeTradeBreakdown({ ledgerTarget: 330, margin: 0 }),
  },
};

export const Sell: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: -240,
    sellsTotal: 240,
    trade: makeTradeBreakdown({
      ahead: 240,
      amount: -240,
      ledgerTarget: -240,
      margin: 0,
      rule: "balancedSale",
    }),
  },
};

export const Hold: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: 0,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      amount: 0,
      ledgerTarget: 0,
      margin: 0,
      rule: "balancedNone",
    }),
  },
};

/** Balanced: the ledgers ask for a buy, but investments are further ahead. */
export const BalancedAheadHold: Story = {
  args: {
    buysTotal: 600,
    recommendedAmount: 0,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      ahead: 150,
      amount: 0,
      ledgerTarget: 600,
      margin: 750,
    }),
  },
};

export const BalancedSaleLessBehind: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: -200,
    sellsTotal: 300,
    trade: makeTradeBreakdown({
      ahead: 200,
      amount: -200,
      ledgerTarget: -300,
      margin: -100,
      rule: "balancedSale",
    }),
  },
};

export const AggressiveBuy: Story = {
  args: {
    buysTotal: 500,
    recommendedAmount: 300,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      alreadyInvestedThisMonth: 200,
      amount: 300,
      ledgerTarget: 500,
      margin: 400,
      posture: Posture.Aggressive,
      rule: "aggressiveBuy",
    }),
  },
};

export const AggressiveCashSale: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: -200,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      ahead: 400,
      amount: -200,
      cashGap: 200,
      ledgerTarget: 0,
      margin: 400,
      posture: Posture.Aggressive,
      rule: "aggressiveSale",
    }),
  },
};

export const AggressiveHold: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: 0,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      ahead: 400,
      amount: 0,
      ledgerTarget: 0,
      margin: 400,
      posture: Posture.Aggressive,
      rule: "aggressiveSale",
    }),
  },
};

export const ConservativeBuy: Story = {
  args: {
    buysTotal: 500,
    recommendedAmount: 300,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      amount: 300,
      ledgerTarget: 500,
      margin: 200,
      posture: Posture.Conservative,
      rule: "conservativeBuy",
    }),
  },
};

export const ConservativeSellsGain: Story = {
  args: {
    buysTotal: 150,
    recommendedAmount: -250,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      ahead: 250,
      amount: -250,
      ledgerTarget: 150,
      margin: 400,
      posture: Posture.Conservative,
      rule: "conservativeBuy",
    }),
  },
};

export const ConservativeSellsAhead: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: -400,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      ahead: 400,
      amount: -400,
      ledgerTarget: 0,
      margin: 400,
      posture: Posture.Conservative,
      rule: "conservativeSale",
    }),
  },
};

export const ConservativeHold: Story = {
  args: {
    buysTotal: 0,
    recommendedAmount: 0,
    sellsTotal: 0,
    trade: makeTradeBreakdown({
      amount: 0,
      ledgerTarget: 0,
      margin: -100,
      posture: Posture.Conservative,
      rule: "conservativeSale",
    }),
  },
};

export const NoBreakdown: Story = {
  args: { buysTotal: 450, recommendedAmount: 330, sellsTotal: 120 },
};

export const NotSaved: Story = {
  args: { buysTotal: 450, recommendedAmount: undefined, sellsTotal: 120 },
};

export const Changed: Story = {
  args: {
    buysTotal: 450,
    change: "different",
    recommendedAmount: 330,
    sellsTotal: 120,
    trade: makeTradeBreakdown(),
  },
};

export const NeedsValues: Story = {
  args: {
    buysTotal: 450,
    change: "incomplete",
    recommendedAmount: 330,
    sellsTotal: 120,
    trade: makeTradeBreakdown(),
  },
};
