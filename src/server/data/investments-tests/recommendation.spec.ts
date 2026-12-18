import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("@/server/data/ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";
import {
  makeLedgerMonthFigures,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { getInvestmentsSummary } from "@/server/data/investments-summary";
import {
  resetFakeDatabase,
  stored,
} from "@/server/data/investments-tests/fake-database";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";

const DECEMBER = monthBounds("2026-12")!;

beforeEach(resetFakeDatabase);

afterEach(() => {
  vi.clearAllMocks();
});

// Checking is entered at $1,500 and the fund at $1,080. The ledger's $1,200
// invested includes this month's $200 target, so the fund started $80 ahead
// of its $1,000, and Balanced buys $200 less that $80.
describe("getInvestmentsSummary — recommendation", () => {
  interface StoredEntries {
    accountBalances?: Record<string, number>;
    cardBalances?: Record<string, CardBalances>;
    holdingBalances?: Record<string, number>;
    result?: ReconciliationResult;
  }

  function storeEntries(
    month: string,
    {
      accountBalances = { checking: 1500 },
      cardBalances = {},
      holdingBalances = { fund: 1080 },
      result,
    }: StoredEntries = {},
  ) {
    stored[`users/uid-1/reconciliations/${month}`] = {
      accountBalances,
      cardBalances,
      holdingBalances,
      // A month saved before inputs were saved as entered also kept a result.
      ...(result !== undefined ? { result } : {}),
      updatedAt: `${month}-10T12:00:00.000Z`,
    };
  }

  async function recommendation() {
    const { summary } = await getInvestmentsSummary(
      "uid-1",
      "2026-12",
      DECEMBER,
    );
    return summary.recommendation;
  }

  beforeEach(() => {
    stored["users/uid-1/investmentAccounts"] = {
      fund: { name: "Fund", targetPercent: 100 },
    };
    stored["users/uid-1/reconciliationAccounts"] = {
      checking: { name: "Checking", targetFloat: 1000, tier: "short-term" },
    };
    vi.mocked(listLedgerMonthFigures).mockResolvedValue([
      makeLedgerMonthFigures({
        cashBalance: 0,
        investmentBalance: 1200,
        monthlyInvestmentTarget: 200,
      }),
    ]);
  });

  it("works out the trade from the month's entries", async () => {
    storeEntries("2026-12");
    expect(await recommendation()).toEqual({
      holdingSplit: [{ accountId: "fund", accountName: "Fund", amount: 120 }],
      recommendedAmount: 120,
      trade: {
        ahead: 0,
        alreadyInvestedThisMonth: 0,
        amount: 120,
        cashGap: 0,
        ledgerTarget: 200,
        margin: 80,
        posture: Posture.Balanced,
        rule: "balancedBuy",
      },
      tradeByPosture: {
        [Posture.Aggressive]: 200,
        [Posture.Balanced]: 120,
        [Posture.Conservative]: 120,
      },
    });
  });

  // At $1,500 the fund started $500 ahead, $300 more than this month's buy.
  it("works out the trade each posture would recommend", async () => {
    storeEntries("2026-12", { holdingBalances: { fund: 1500 } });
    expect(await recommendation()).toMatchObject({
      tradeByPosture: {
        [Posture.Aggressive]: 200,
        [Posture.Balanced]: 0,
        [Posture.Conservative]: -300,
      },
    });
  });

  it("previews the same trade for the chosen posture as it recommends", async () => {
    storeEntries("2026-12", { holdingBalances: { fund: 1500 } });
    stored["users/uid-1/settings"] = { reconciliationPosture: "conservative" };
    expect(await recommendation()).toMatchObject({
      recommendedAmount: -300,
      tradeByPosture: { [Posture.Conservative]: -300 },
    });
  });

  it("ignores a result an older month stored with the entries", async () => {
    storeEntries("2026-12", {
      result: makeReconciliationResult({ recommendedInvestment: 999 }),
    });
    expect(await recommendation()).toMatchObject({ recommendedAmount: 120 });
  });

  it("follows today's posture", async () => {
    storeEntries("2026-12");
    stored["users/uid-1/settings"] = { reconciliationPosture: "aggressive" };
    expect(await recommendation()).toMatchObject({ recommendedAmount: 200 });
  });

  it("follows today's ledger figures", async () => {
    storeEntries("2026-12");
    vi.mocked(listLedgerMonthFigures).mockResolvedValue([
      makeLedgerMonthFigures({
        cashBalance: 0,
        investmentBalance: 1500,
        monthlyInvestmentTarget: 500,
      }),
    ]);
    expect(await recommendation()).toMatchObject({ recommendedAmount: 420 });
  });

  it("splits the buy across today's holdings", async () => {
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", targetPercent: 50 },
      fund: { name: "Fund", targetPercent: 50 },
    };
    storeEntries("2026-12", { holdingBalances: { bonds: 0, fund: 1080 } });
    expect(await recommendation()).toMatchObject({
      holdingSplit: [{ accountId: "bonds", accountName: "Bonds", amount: 120 }],
    });
  });

  it.each([
    ["a cash account", { accountBalances: {} }],
    ["a holding", { holdingBalances: {} }],
  ])(
    "asks for balances while %s balance is missing",
    async (_label, entries) => {
      storeEntries("2026-12", entries);
      expect(await recommendation()).toEqual({ missing: "balances" });
    },
  );

  it("recommends with only a card's statement balance entered", async () => {
    stored["users/uid-1/creditCards"] = { visa: { name: "Card" } };
    storeEntries("2026-12", {
      cardBalances: { visa: { statementBalance: 100 } },
    });
    expect(await recommendation()).not.toHaveProperty("missing");
  });

  it("asks for balances while a card balance is missing", async () => {
    stored["users/uid-1/creditCards"] = { visa: { name: "Card" } };
    storeEntries("2026-12", {
      cardBalances: { visa: { totalBalance: 100 } },
    });
    expect(await recommendation()).toEqual({ missing: "balances" });
  });

  it("asks for balances when a holding is added after the month's entries", async () => {
    storeEntries("2026-12");
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", targetPercent: 40 },
      fund: { name: "Fund", targetPercent: 60 },
    };
    expect(await recommendation()).toEqual({ missing: "balances" });
  });

  it("doesn't fall back to an earlier month's entries", async () => {
    storeEntries("2026-11");
    expect(await recommendation()).toEqual({ missing: "balances" });
  });

  it("asks for a cash account when there are none", async () => {
    storeEntries("2026-12");
    delete stored["users/uid-1/reconciliationAccounts"];
    expect(await recommendation()).toEqual({ missing: "cashAccounts" });
  });

  it("asks for a cash account when the only account is an investment one", async () => {
    storeEntries("2026-12", { accountBalances: { brokerage: 500 } });
    stored["users/uid-1/reconciliationAccounts"] = {
      brokerage: { name: "Brokerage", targetFloat: 0, tier: "investment" },
    };
    expect(await recommendation()).toEqual({ missing: "cashAccounts" });
  });

  it("asks for a holding when the ledgers invest but there are none", async () => {
    storeEntries("2026-12");
    delete stored["users/uid-1/investmentAccounts"];
    expect(await recommendation()).toEqual({ missing: "holdings" });
  });
});
