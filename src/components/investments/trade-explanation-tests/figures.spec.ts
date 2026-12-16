import { describe, expect, it } from "vitest";

import { TRADE_EXPLANATION_COPY as COPY } from "@/components/investments/copy";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeTradeBreakdown } from "@/lib/reconciliation/fixtures";

const { Conservative } = Posture;

describe("explainTrade — what the ledgers ask", () => {
  it.each([
    ["a buy", 600, COPY.ledgersBuy("$600.00")],
    ["a sale", -250, COPY.ledgersSell("$250.00")],
    ["nothing", 0, COPY.ledgersNone],
  ])("starts with %s", (_label, ledgerTarget, expected) => {
    expect(explainTrade(makeTradeBreakdown({ ledgerTarget }))[0]).toBe(
      expected,
    );
  });

  it("says there was nothing to trade without ledgers", () => {
    expect(
      explainTrade(
        makeTradeBreakdown({
          amount: 0,
          ledgerTarget: undefined,
          rule: "noLedgers",
        }),
      ),
    ).toEqual([COPY.noLedgers]);
  });
});

describe("explainTrade — where investments stood", () => {
  it.each([
    ["ahead", 750, COPY.marginAhead("$750.00")],
    ["behind", -80, COPY.marginBehind("$80.00")],
    ["even", 0, COPY.marginEven],
  ])("says when they were %s", (_label, margin, expected) => {
    expect(explainTrade(makeTradeBreakdown({ margin }))[1]).toBe(expected);
  });

  it("mentions money already invested", () => {
    expect(
      explainTrade(makeTradeBreakdown({ alreadyInvestedThisMonth: 120 })),
    ).toContain(COPY.alreadyInvested("$120.00"));
  });

  it("leaves out money already invested when there is none", () => {
    expect(
      explainTrade(
        makeTradeBreakdown({
          alreadyInvestedThisMonth: 0,
          amount: 330,
          ledgerTarget: 450,
          margin: 120,
          rule: "balancedBuy",
        }),
      ),
    ).toEqual([
      COPY.ledgersBuy("$450.00"),
      COPY.marginAhead("$120.00"),
      COPY.rule.balancedBuy(COPY.outcome.buy("$330.00")),
    ]);
  });
});

describe("explainTrade — money already invested this month", () => {
  it.each([
    [
      "ahead",
      {
        ahead: 250,
        amount: -250,
        ledgerTarget: 0,
        rule: "conservativeSale" as const,
        margin: 250,
      },
      COPY.aheadBeforeInvesting("$250.00"),
    ],
    [
      "not ahead",
      {
        ahead: 0,
        amount: 0,
        ledgerTarget: 0,
        rule: "conservativeSale" as const,
        margin: 0,
      },
      COPY.notAheadBeforeInvesting,
    ],
  ])("leaves it out of how far %s", (_label, figures, expected) => {
    expect(
      explainTrade(
        makeTradeBreakdown({
          ...figures,
          alreadyInvestedThisMonth: 300,
          posture: Conservative,
        }),
      ),
    ).toContain(expected);
  });
});
