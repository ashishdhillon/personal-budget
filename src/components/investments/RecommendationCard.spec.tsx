import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RECOMMENDATION_CARD_COPY } from "./copy";
import {
  RecommendationCard,
  type RecommendationCardProps,
} from "./RecommendationCard";

afterEach(cleanup);

function makeProps(
  overrides: Partial<RecommendationCardProps> = {},
): RecommendationCardProps {
  return {
    buysTotal: 450,
    recommendedAmount: 330,
    sellsTotal: 120,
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

describe("RecommendationCard — margin note", () => {
  it("notes the recommendation is unadjusted while margin is pending", () => {
    render(<RecommendationCard {...makeProps({ marginPending: true })} />);
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.notMarginAdjusted),
    ).toBeDefined();
  });

  it("omits the note when margin is not pending", () => {
    render(<RecommendationCard {...makeProps({ marginPending: false })} />);
    expect(
      screen.queryByText(RECOMMENDATION_CARD_COPY.notMarginAdjusted),
    ).toBeNull();
  });
});
