import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RECOMMENDATION_CARD_COPY } from "@/components/investments/copy";
import {
  RecommendationCard,
  type RecommendationCardProps,
} from "@/components/investments/RecommendationCard";
import { explainTrade } from "@/components/investments/trade-explanation";
import { makeTradeBreakdown } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function makeProps(
  overrides: Partial<RecommendationCardProps> = {},
): RecommendationCardProps {
  return {
    buysTotal: 450,
    recommendedAmount: 330,
    sellsTotal: 120,
    trade: makeTradeBreakdown(),
    ...overrides,
  };
}

describe("RecommendationCard — headline", () => {
  it("shows a buy for a positive recommendation", () => {
    render(<RecommendationCard {...makeProps({ recommendedAmount: 330 })} />);
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.buy("$330.00")),
    ).toBeDefined();
  });

  it("shows a sell for a negative recommendation", () => {
    render(<RecommendationCard {...makeProps({ recommendedAmount: -75 })} />);
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.sell("$75.00")),
    ).toBeDefined();
  });

  it("shows a hold for a zero recommendation", () => {
    render(<RecommendationCard {...makeProps({ recommendedAmount: 0 })} />);
    expect(screen.getByText(RECOMMENDATION_CARD_COPY.hold)).toBeDefined();
  });
});

describe("RecommendationCard — ledger totals", () => {
  it("shows the ledgers' buys and sells", () => {
    render(<RecommendationCard {...makeProps()} />);
    expect(
      screen.getByText(
        RECOMMENDATION_CARD_COPY.buysAndSells("$450.00", "$120.00"),
      ),
    ).toBeDefined();
  });
});

describe("RecommendationCard — explanation", () => {
  it("explains how the trade was reached", () => {
    const trade = makeTradeBreakdown({
      ahead: 150,
      amount: 0,
      ledgerTarget: 600,
      margin: 750,
    });
    render(
      <RecommendationCard {...makeProps({ recommendedAmount: 0, trade })} />,
    );
    expect(screen.getByText(explainTrade(trade).join(" "))).toBeDefined();
  });

  it("shows the recommendation without an explanation when there is no breakdown", () => {
    const { container } = render(
      <RecommendationCard {...makeProps({ trade: undefined })} />,
    );
    expect(
      Array.from(container.querySelectorAll("p"), (p) => p.textContent),
    ).toEqual([
      RECOMMENDATION_CARD_COPY.buy("$330.00"),
      RECOMMENDATION_CARD_COPY.buysAndSells("$450.00", "$120.00"),
    ]);
  });
});
