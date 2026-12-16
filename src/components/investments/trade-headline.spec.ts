import { describe, expect, it } from "vitest";

import { RECOMMENDATION_CARD_COPY } from "@/components/investments/copy";
import { tradeHeadline } from "@/components/investments/trade-headline";

describe("tradeHeadline", () => {
  it("names a buy with its amount", () => {
    expect(tradeHeadline(1234.5)).toBe(
      RECOMMENDATION_CARD_COPY.buy("$1,234.50"),
    );
  });

  it("names a sale with its amount, unsigned", () => {
    expect(tradeHeadline(-200)).toBe(RECOMMENDATION_CARD_COPY.sell("$200.00"));
  });

  it("says there is nothing to trade at zero", () => {
    expect(tradeHeadline(0)).toBe(RECOMMENDATION_CARD_COPY.hold);
  });

  it("treats negative zero as nothing to trade", () => {
    expect(tradeHeadline(-0)).toBe(RECOMMENDATION_CARD_COPY.hold);
  });
});
