import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  recommendTrade,
  type TradeRecommendationInput,
} from "@/lib/reconciliation/posture-recommendation";

const { Aggressive, Balanced, Conservative } = Posture;

function trade(overrides: Partial<TradeRecommendationInput>): number {
  return recommendTrade({
    alreadyInvestedThisMonth: 0,
    cashGap: 0,
    ledgerTarget: 0,
    margin: 0,
    posture: Balanced,
    ...overrides,
  }).amount;
}

describe("recommendTrade — Aggressive", () => {
  it.each([
    ["ahead", 200, 0],
    ["behind", -200, 0],
    ["cash is short", 0, 900],
  ])("buys the full amount when %s", (_label, margin, cashGap) => {
    expect(
      trade({ cashGap, ledgerTarget: 500, margin, posture: Aggressive }),
    ).toBe(500);
  });

  it.each([
    ["the cash gap when investments can spare more", 200, 400, -200],
    ["only the amount ahead when the gap is bigger", 600, 400, -400],
    ["nothing without a gap", 0, 400, 0],
    ["nothing when behind", 200, -100, 0],
  ])("sells %s", (_label, cashGap, margin, expected) => {
    expect(trade({ cashGap, margin, posture: Aggressive })).toBe(expected);
  });

  it("sells down to the ledgers' balance when behind on a sale", () => {
    expect(
      trade({
        cashGap: 1000,
        ledgerTarget: -100,
        margin: -80,
        posture: Aggressive,
      }),
    ).toBe(-20);
  });

  it("doesn't make a sale the ledgers call for when cash covers it", () => {
    expect(trade({ ledgerTarget: -100, posture: Aggressive })).toBe(0);
  });

  it("doesn't sell in a month the ledgers call for a buy", () => {
    expect(
      trade({
        alreadyInvestedThisMonth: 300,
        cashGap: 100,
        ledgerTarget: 300,
        margin: 50,
        posture: Aggressive,
      }),
    ).toBe(0);
  });

  it("ignores less than a cent of ledger target", () => {
    expect(
      trade({
        cashGap: 200,
        ledgerTarget: 1e-13,
        margin: 400,
        posture: Aggressive,
      }),
    ).toBe(-200);
  });
});

describe("recommendTrade — Balanced", () => {
  it.each([
    ["a buy, less when ahead", 500, 200, 300],
    ["no buy when further ahead than it", 150, 400, 0],
    ["a full buy when behind", 500, -200, 500],
    ["a sale, less when behind", -300, -100, -200],
    ["no sale when further behind than it", -50, -200, 0],
    ["a full sale when ahead", -300, 100, -300],
    ["nothing when the ledgers call for nothing", 0, 400, 0],
  ])("recommends %s", (_label, ledgerTarget, margin, expected) => {
    expect(trade({ ledgerTarget, margin })).toBe(expected);
  });

  it("doesn't sell to fill a cash gap", () => {
    expect(trade({ cashGap: 600, margin: 400 })).toBe(0);
  });
});

describe("recommendTrade — Conservative", () => {
  it.each([
    ["a buy, less when ahead", 500, 200, 300],
    ["a full buy when behind", 500, -200, 500],
    ["a sale of what is left ahead after a buy", 150, 400, -250],
    ["a sale of everything ahead", 0, 400, -400],
    ["nothing when behind", 0, -100, 0],
    ["the ledgers' full sale when behind", -300, -100, -300],
    ["the ledgers' sale and the market gain", -300, 100, -400],
  ])("recommends %s", (_label, ledgerTarget, margin, expected) => {
    expect(trade({ ledgerTarget, margin, posture: Conservative })).toBe(
      expected,
    );
  });

  it.each([
    ["buys what the gain leaves", 250, 0, 50],
    ["does nothing once more than that is invested", 250, 200, 0],
    ["sells a gain bigger than the buy", 400, 0, -100],
    ["sells the same gain after investing", 400, 200, -100],
  ])(
    "%s when the ledgers call for $300",
    (_label, margin, invested, expected) => {
      expect(
        trade({
          alreadyInvestedThisMonth: invested,
          ledgerTarget: 300,
          margin,
          posture: Conservative,
        }),
      ).toBe(expected);
    },
  );
});

describe("recommendTrade — no ledgers", () => {
  it.each([Aggressive, Balanced, Conservative])(
    "recommends no %s trade",
    (posture) => {
      expect(
        trade({ cashGap: 600, ledgerTarget: undefined, margin: 400, posture }),
      ).toBe(0);
    },
  );
});

describe("recommendTrade — money already invested", () => {
  it.each([Aggressive, Balanced, Conservative])(
    "comes off a %s buy",
    (posture) => {
      expect(
        trade({ alreadyInvestedThisMonth: 120, ledgerTarget: 200, posture }),
      ).toBe(80);
    },
  );

  it.each([
    [Aggressive, 0],
    [Aggressive, 300],
    [Balanced, 0],
    [Balanced, 300],
    [Conservative, 0],
    [Conservative, 300],
  ])(
    "doesn't cause a %s sale when the ledgers call for %d",
    (posture, ledgerTarget) => {
      expect(
        trade({
          alreadyInvestedThisMonth: 400,
          cashGap: 500,
          ledgerTarget,
          posture,
        }),
      ).toBe(0);
    },
  );

  it.each([Aggressive, Balanced, Conservative])(
    "doesn't deepen a %s sale",
    (posture) => {
      expect(
        trade({
          alreadyInvestedThisMonth: 50,
          cashGap: 500,
          ledgerTarget: -150,
          posture,
        }),
      ).toBe(-150);
    },
  );
});

describe("recommendTrade — breakdown", () => {
  it("returns the figures the trade was worked out from, in cents", () => {
    expect(
      recommendTrade({
        alreadyInvestedThisMonth: 100.004,
        cashGap: 250.001,
        ledgerTarget: 600.002,
        margin: 750.003,
        posture: Conservative,
      }),
    ).toEqual({
      ahead: 150,
      alreadyInvestedThisMonth: 100,
      amount: -150,
      cashGap: 250,
      ledgerTarget: 600,
      margin: 750,
      posture: Conservative,
      rule: "conservativeBuy",
    });
  });

  const withoutLedgers = () =>
    recommendTrade({
      alreadyInvestedThisMonth: 0,
      cashGap: 0,
      ledgerTarget: undefined,
      margin: 400,
      posture: Balanced,
    });

  it("has no ledger target without ledgers", () => {
    expect(withoutLedgers().ledgerTarget).toBeUndefined();
  });

  it("has nothing ahead without ledgers", () => {
    expect(withoutLedgers().ahead).toBe(0);
  });

  it.each([
    [Aggressive, 500, "aggressiveBuy"],
    [Aggressive, 0, "aggressiveSale"],
    [Aggressive, -100, "aggressiveSale"],
    [Balanced, 500, "balancedBuy"],
    [Balanced, 0, "balancedNone"],
    [Balanced, -100, "balancedSale"],
    [Conservative, 500, "conservativeBuy"],
    [Conservative, 0, "conservativeSale"],
    [Conservative, -100, "conservativeSale"],
  ] as const)(
    "names the %s rule for a ledger target of %d",
    (posture, ledgerTarget, rule) => {
      expect(
        recommendTrade({
          alreadyInvestedThisMonth: 0,
          cashGap: 0,
          ledgerTarget,
          margin: 0,
          posture,
        }).rule,
      ).toBe(rule);
    },
  );

  it("names no rule but the lack of ledgers without them", () => {
    expect(withoutLedgers().rule).toBe("noLedgers");
  });
});
