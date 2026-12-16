import { describe, expect, it } from "vitest";

import { TRADE_EXPLANATION_COPY as COPY } from "@/components/investments/copy";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  recommendTrade,
  type TradeRecommendationInput,
} from "@/lib/reconciliation/posture-recommendation";

const { Aggressive, Balanced, Conservative } = Posture;
const { outcome, rule } = COPY;

describe("explainTrade — with recommendTrade's own figures", () => {
  const explained = (input: Partial<TradeRecommendationInput>) =>
    explainTrade(
      recommendTrade({
        alreadyInvestedThisMonth: 0,
        cashGap: 0,
        ledgerTarget: 0,
        margin: 0,
        posture: Balanced,
        ...input,
      }),
    );

  it.each([
    [
      "a Balanced buy covered by a gain",
      { ledgerTarget: 600, margin: 750 },
      [
        COPY.ledgersBuy("$600.00"),
        COPY.marginAhead("$750.00"),
        rule.balancedBuy(outcome.hold),
      ],
    ],
    [
      "a Balanced sale, less what is behind",
      { ledgerTarget: -300, margin: -100 },
      [
        COPY.ledgersSell("$300.00"),
        COPY.marginBehind("$100.00"),
        rule.balancedSale(outcome.sell("$200.00")),
      ],
    ],
    [
      "an Aggressive buy, less what is invested",
      { alreadyInvestedThisMonth: 200, ledgerTarget: 500, posture: Aggressive },
      [
        COPY.ledgersBuy("$500.00"),
        COPY.marginEven,
        COPY.alreadyInvested("$200.00"),
        rule.aggressiveBuy(outcome.buy("$300.00")),
      ],
    ],
    [
      "an Aggressive sale for cash",
      { cashGap: 200, margin: 400, posture: Aggressive },
      [
        COPY.ledgersNone,
        COPY.marginAhead("$400.00"),
        COPY.cashShort("$200.00"),
        COPY.aheadAfterLedgers("$400.00"),
        rule.aggressiveSale(outcome.sell("$200.00")),
      ],
    ],
    [
      "a Conservative sale of the gain left after a buy",
      { ledgerTarget: 150, margin: 400, posture: Conservative },
      [
        COPY.ledgersBuy("$150.00"),
        COPY.marginAhead("$400.00"),
        COPY.aheadAfterLedgers("$250.00"),
        rule.conservativeBuy(outcome.sell("$250.00")),
      ],
    ],
    [
      "no Aggressive sale the ledgers ask for when cash is covered",
      { ledgerTarget: -300, margin: 100, posture: Aggressive },
      [
        COPY.ledgersSell("$300.00"),
        COPY.marginAhead("$100.00"),
        COPY.cashCovered,
        COPY.aheadAfterLedgers("$400.00"),
        rule.aggressiveSale(outcome.hold),
      ],
    ],
    [
      "the ledgers' full Conservative sale when behind",
      { ledgerTarget: -300, margin: -100, posture: Conservative },
      [
        COPY.ledgersSell("$300.00"),
        COPY.marginBehind("$100.00"),
        COPY.aheadAfterLedgers("$200.00"),
        rule.conservativeSale(outcome.sell("$300.00")),
      ],
    ],
    [
      "no Conservative sale of money just invested",
      { alreadyInvestedThisMonth: 300, posture: Conservative },
      [
        COPY.ledgersNone,
        COPY.marginEven,
        COPY.alreadyInvested("$300.00"),
        COPY.notAheadBeforeInvesting,
        rule.conservativeSale(outcome.hold),
      ],
    ],
  ])("explains %s", (_label, input, expected) => {
    expect(explained(input)).toEqual(expected);
  });
});
