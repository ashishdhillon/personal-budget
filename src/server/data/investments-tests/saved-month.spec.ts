import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("@/server/data/ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  reconciliationExpenseToFirebase,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { reconciliationToFirebase } from "@/lib/firebase/schema/reconciliations";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import { getInvestmentsSummary } from "@/server/data/investments";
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

function dropSavedTrade() {
  const saved = stored["users/uid-1/reconciliations/2026-12"] as {
    result: { trade?: unknown };
  };
  delete saved.result.trade;
}

describe("getInvestmentsSummary — saved month", () => {
  const setup = {
    accounts: [
      {
        id: "checking",
        name: "Checking",
        targetFloat: 1000,
        tier: ReconciliationAccountTier.ShortTerm,
      },
    ],
    cards: [],
    expenses: [],
  };
  const entries = {
    accountBalances: { checking: 1500 },
    alreadyInvestedThisMonth: 0,
    cardBalances: {},
    expenseAmounts: {},
    holdingBalances: { fund: 1080 },
  };
  const ledgers = [
    makeLedgerMonthFigures({
      cashBalance: 0,
      investmentBalance: 1200,
      monthlyInvestmentTarget: 200,
    }),
  ];

  /** Saves the month as /reconcile does, under a Balanced posture. */
  function saveMonth(month: string) {
    const { result } = calculateReconciliation({
      ...setup,
      ...entries,
      holdings: [{ id: "fund", targetPercent: 100 }],
      ledgers,
      posture: Posture.Balanced,
    });
    stored[`users/uid-1/reconciliations/${month}`] = reconciliationToFirebase({
      ...entries,
      result,
      savedAt: new Date("2026-12-10T12:00:00Z"),
    });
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
    vi.mocked(listLedgerMonthFigures).mockResolvedValue(ledgers);
  });

  it("shows the result saved on Reconcile", async () => {
    saveMonth("2026-12");
    expect(await recommendation()).toEqual({
      change: undefined,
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
    });
  });

  it("says so when the posture changes but the trade doesn't", async () => {
    saveMonth("2026-12");
    stored["users/uid-1/settings/reconciliationPosture"] = "conservative";
    expect(await recommendation()).toMatchObject({
      change: "different",
      recommendedAmount: 120,
    });
  });

  it("shows a month saved without its breakdown as it was saved", async () => {
    saveMonth("2026-12");
    dropSavedTrade();
    expect(await recommendation()).toMatchObject({
      change: undefined,
      recommendedAmount: 120,
      trade: undefined,
    });
  });

  it("says a month saved without its breakdown differs when its figures do", async () => {
    saveMonth("2026-12");
    dropSavedTrade();
    stored["users/uid-1/settings/reconciliationPosture"] = "aggressive";
    expect((await recommendation())?.change).toBe("different");
  });

  it("keeps the saved figures and says so when the posture changes", async () => {
    saveMonth("2026-12");
    stored["users/uid-1/settings/reconciliationPosture"] = "aggressive";
    expect(await recommendation()).toMatchObject({
      change: "different",
      recommendedAmount: 120,
    });
  });

  it("ignores a change that leaves the page's figures as they were", async () => {
    saveMonth("2026-12");
    stored["users/uid-1/reconciliationAccounts"] = {
      checking: { name: "Checking", targetFloat: 1300, tier: "short-term" },
    };
    expect((await recommendation())?.change).toBeUndefined();
  });

  it("ignores a cash gap the Balanced explanation doesn't show", async () => {
    saveMonth("2026-12");
    stored["users/uid-1/reconciliationAccounts"] = {
      checking: { name: "Checking", targetFloat: 2500, tier: "short-term" },
    };
    expect((await recommendation())?.change).toBeUndefined();
  });

  // Checking holds $500 beyond its float. $550 rent leaves a $50 gap, which
  // Aggressive covers from the holdings' $80 gain. $700 and $800 leave gaps
  // both capped at that $80, so only the cash gap the explanation shows changes.
  it.each([
    ["now calls for a sale", 450, 550, 0],
    ["leaves the sale capped by the gain", 700, 800, -80],
  ])(
    "says so when a fixed expense rises and %s",
    async (_label, savedRent, rentNow, savedAmount) => {
      const noBuy = [
        makeLedgerMonthFigures({
          cashBalance: 0,
          investmentBalance: 1000,
          monthlyInvestmentTarget: 0,
        }),
      ];
      const rent = {
        id: "rent",
        isFixed: true,
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: savedRent,
      };
      const month = { ...entries, expenseAmounts: { rent: savedRent } };
      const { result } = calculateReconciliation({
        ...setup,
        ...month,
        expenses: [rent],
        holdings: [{ id: "fund", targetPercent: 100 }],
        ledgers: noBuy,
        posture: Posture.Aggressive,
      });
      stored["users/uid-1/reconciliations/2026-12"] = reconciliationToFirebase({
        ...month,
        result,
        savedAt: new Date("2026-12-10T12:00:00Z"),
      });
      stored["users/uid-1/settings/reconciliationPosture"] = "aggressive";
      stored["users/uid-1/reconciliationExpenses"] = {
        rent: reconciliationExpenseToFirebase({
          ...rent,
          typicalAmount: rentNow,
        }),
      };
      vi.mocked(listLedgerMonthFigures).mockResolvedValue(noBuy);
      expect(await recommendation()).toMatchObject({
        change: "different",
        recommendedAmount: savedAmount,
      });
    },
  );

  it("says so when today's setup needs values the month doesn't have", async () => {
    saveMonth("2026-12");
    stored["users/uid-1/reconciliationAccounts"] = {
      checking: { name: "Checking", targetFloat: 1000, tier: "short-term" },
      savings: { name: "Savings", targetFloat: 500, tier: "reserve" },
    };
    expect((await recommendation())?.change).toBe("incomplete");
  });

  it("doesn't fall back to an earlier month", async () => {
    saveMonth("2026-11");
    expect(await recommendation()).toBeUndefined();
  });

  it("has no recommendation when the month was saved incomplete", async () => {
    stored["users/uid-1/reconciliations/2026-12"] = reconciliationToFirebase({
      ...entries,
      savedAt: new Date("2026-12-10T12:00:00Z"),
    });
    expect(await recommendation()).toBeUndefined();
  });
});
