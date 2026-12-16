import { describe, expect, it } from "vitest";

import { TRADE_EXPLANATION_COPY as COPY } from "@/components/investments/copy";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeTradeBreakdown } from "@/lib/reconciliation/fixtures";

const { Aggressive, Balanced, Conservative } = Posture;
const { outcome, rule } = COPY;

describe("explainTrade — Balanced", () => {
  it.each([
    [
      "a buy, less what is ahead",
      {
        amount: 330,
        ledgerTarget: 450,
        rule: "balancedBuy" as const,
        margin: 120,
      },
      rule.balancedBuy(outcome.buy("$330.00")),
    ],
    [
      "nothing to buy when investments are further ahead",
      {
        ahead: 150,
        amount: 0,
        ledgerTarget: 600,
        rule: "balancedBuy" as const,
        margin: 750,
      },
      rule.balancedBuy(outcome.hold),
    ],
    [
      "a sale, less what is behind",
      {
        amount: -200,
        ledgerTarget: -300,
        rule: "balancedSale" as const,
        margin: -100,
      },
      rule.balancedSale(outcome.sell("$200.00")),
    ],
    [
      "no sale when further behind",
      {
        amount: 0,
        ledgerTarget: -50,
        rule: "balancedSale" as const,
        margin: -200,
      },
      rule.balancedSale(outcome.hold),
    ],
    [
      "nothing when the ledgers ask for nothing, even when ahead",
      {
        ahead: 400,
        amount: 0,
        ledgerTarget: 0,
        rule: "balancedNone" as const,
        margin: 400,
      },
      rule.balancedNone(outcome.hold),
    ],
  ])("explains %s", (_label, figures, expected) => {
    const sentences = explainTrade(
      makeTradeBreakdown({ ...figures, posture: Balanced }),
    );
    expect(sentences.at(-1)).toBe(expected);
  });
});

describe("explainTrade — Aggressive", () => {
  it.each([
    [
      "the full buy",
      {
        amount: 500,
        ledgerTarget: 500,
        rule: "aggressiveBuy" as const,
        margin: 200,
      },
      [rule.aggressiveBuy(outcome.buy("$500.00"))],
    ],
    [
      "nothing to buy once it is invested",
      {
        alreadyInvestedThisMonth: 300,
        amount: 0,
        ledgerTarget: 300,
        rule: "aggressiveBuy" as const,
        margin: 50,
      },
      [rule.aggressiveBuy(outcome.hold)],
    ],
    [
      "a sale to cover a cash gap",
      {
        ahead: 400,
        amount: -200,
        cashGap: 200,
        ledgerTarget: 0,
        rule: "aggressiveSale" as const,
        margin: 400,
      },
      [
        COPY.cashShort("$200.00"),
        COPY.aheadAfterLedgers("$400.00"),
        rule.aggressiveSale(outcome.sell("$200.00")),
      ],
    ],
    [
      "no sale without a cash gap",
      {
        ahead: 400,
        amount: 0,
        cashGap: 0,
        ledgerTarget: 0,
        rule: "aggressiveSale" as const,
        margin: 400,
      },
      [
        COPY.cashCovered,
        COPY.aheadAfterLedgers("$400.00"),
        rule.aggressiveSale(outcome.hold),
      ],
    ],
    [
      "no sale when not ahead",
      {
        ahead: 0,
        amount: 0,
        cashGap: 200,
        ledgerTarget: 0,
        rule: "aggressiveSale" as const,
        margin: -100,
      },
      [
        COPY.cashShort("$200.00"),
        COPY.notAheadAfterLedgers,
        rule.aggressiveSale(outcome.hold),
      ],
    ],
  ])("explains %s", (_label, figures, expected) => {
    const sentences = explainTrade(
      makeTradeBreakdown({ ...figures, posture: Aggressive }),
    );
    expect(sentences.slice(-expected.length)).toEqual(expected);
  });
});

describe("explainTrade — Conservative", () => {
  it.each([
    [
      "a buy, less what is ahead",
      {
        ahead: 0,
        amount: 300,
        ledgerTarget: 500,
        rule: "conservativeBuy" as const,
        margin: 200,
      },
      [COPY.notAheadAfterLedgers, rule.conservativeBuy(outcome.buy("$300.00"))],
    ],
    [
      "a sale of what is still ahead after a buy",
      {
        ahead: 250,
        amount: -250,
        ledgerTarget: 150,
        rule: "conservativeBuy" as const,
        margin: 400,
      },
      [
        COPY.aheadAfterLedgers("$250.00"),
        rule.conservativeBuy(outcome.sell("$250.00")),
      ],
    ],
    [
      "a sale of everything ahead",
      {
        ahead: 400,
        amount: -400,
        ledgerTarget: 0,
        rule: "conservativeSale" as const,
        margin: 400,
      },
      [
        COPY.aheadAfterLedgers("$400.00"),
        rule.conservativeSale(outcome.sell("$400.00")),
      ],
    ],
    [
      "nothing when behind",
      {
        ahead: 0,
        amount: 0,
        ledgerTarget: 0,
        rule: "conservativeSale" as const,
        margin: -100,
      },
      [COPY.notAheadAfterLedgers, rule.conservativeSale(outcome.hold)],
    ],
  ])("explains %s", (_label, figures, expected) => {
    const sentences = explainTrade(
      makeTradeBreakdown({ ...figures, posture: Conservative }),
    );
    expect(sentences.slice(-expected.length)).toEqual(expected);
  });
});
