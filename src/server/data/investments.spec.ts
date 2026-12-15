import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("./ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  reconciliationExpenseToFirebase,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { reconciliationToFirebase } from "@/lib/firebase/schema/reconciliations";
import {
  makeLedgerMonthFigures,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";

import {
  getInvestmentsSummary,
  getReconciliationPosture,
  listInvestmentAccounts,
} from "./investments";
import { listLedgerMonthFigures } from "./ledger-figures";

let stored: Record<string, unknown> = {};

beforeEach(() => {
  stored = {};
  const snapshotOf = (value: unknown) =>
    Promise.resolve({
      exists: () => value !== undefined,
      val: () => value ?? null,
    });
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => snapshotOf(stored[path]),
    // Only the holding-balance read queries, so keys are months.
    orderByKey: () => ({
      endAt: (last: string) => ({
        get: () => {
          const months = Object.entries(stored)
            .filter(([key]) => key.startsWith(`${path}/`))
            .map(([key, value]) => [key.slice(path.length + 1), value])
            .filter(([month]) => (month as string) <= last);
          return snapshotOf(
            months.length > 0 ? Object.fromEntries(months) : undefined,
          );
        },
      }),
    }),
  });
  vi.mocked(getAdminDatabase).mockReturnValue({
    ref: (path: string) => makeRef(path),
  } as never);
  vi.mocked(listLedgerMonthFigures).mockResolvedValue([]);
});

afterEach(() => {
  vi.clearAllMocks();
});

const DECEMBER = monthBounds("2026-12")!;

describe("listInvestmentAccounts", () => {
  it("returns an empty list when none are stored", async () => {
    expect(await listInvestmentAccounts("uid-1")).toEqual([]);
  });

  it("converts each stored account", async () => {
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", targetPercent: 40 },
    };
    expect(await listInvestmentAccounts("uid-1")).toEqual([
      { id: "bonds", name: "Bonds", targetPercent: 40 },
    ]);
  });
});

describe("getReconciliationPosture", () => {
  it("returns the stored posture", async () => {
    stored["users/uid-1/settings/reconciliationPosture"] = "conservative";
    expect(await getReconciliationPosture("uid-1")).toBe(Posture.Conservative);
  });

  it("falls back to Balanced for a non-string value", async () => {
    stored["users/uid-1/settings/reconciliationPosture"] = 3;
    expect(await getReconciliationPosture("uid-1")).toBe(Posture.Balanced);
  });

  it("falls back to Balanced when unset", async () => {
    expect(await getReconciliationPosture("uid-1")).toBe(Posture.Balanced);
  });
});

describe("getInvestmentsSummary", () => {
  it("reads the month's ledger figures for the caller", async () => {
    await getInvestmentsSummary("uid-1", "2026-12", DECEMBER);
    expect(vi.mocked(listLedgerMonthFigures).mock.calls).toEqual([
      ["uid-1", DECEMBER],
    ]);
  });

  it("summarizes the ledger figures", async () => {
    vi.mocked(listLedgerMonthFigures).mockResolvedValue([
      makeLedgerMonthFigures({ monthlyInvestmentTarget: 275 }),
    ]);
    const { summary } = await getInvestmentsSummary(
      "uid-1",
      "2026-12",
      DECEMBER,
    );
    expect(summary.buysTotal).toBe(275);
  });

  it("returns the stored investment accounts", async () => {
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", targetPercent: 40 },
    };
    const { accounts } = await getInvestmentsSummary(
      "uid-1",
      "2026-12",
      DECEMBER,
    );
    expect(accounts.map((a) => a.id)).toEqual(["bonds"]);
  });

  it("returns the stored posture alongside the summary", async () => {
    stored["users/uid-1/settings/reconciliationPosture"] = "aggressive";
    const { posture } = await getInvestmentsSummary(
      "uid-1",
      "2026-12",
      DECEMBER,
    );
    expect(posture).toBe(Posture.Aggressive);
  });

  it("picks the saved holding balances against today's holdings", async () => {
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", targetPercent: 40 },
      stocks: { name: "Stocks", targetPercent: 60 },
    };
    const save = (month: string, holdingBalances: Record<string, number>) => {
      stored[`users/uid-1/reconciliations/${month}`] = reconciliationToFirebase(
        {
          ...makeReconciliation({ holdingBalances }),
          savedAt: new Date(`${month}-10T12:00:00Z`),
        },
      );
    };
    save("2026-10", { bonds: 40, stocks: 60 });
    save("2026-11", { stocks: 200 });
    save("2027-01", { bonds: 1, stocks: 1 });
    const { holdingSnapshot } = await getInvestmentsSummary(
      "uid-1",
      "2026-12",
      DECEMBER,
    );
    expect(holdingSnapshot?.month).toBe("2026-10");
  });
});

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
      margin: 80,
      recommendedAmount: 120,
    });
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

  // Checking holds $500 beyond its float, so $550 rent leaves a $50 gap, which
  // Aggressive covers from the holdings' $80 gain.
  it("says so when a fixed expense rises and now calls for a sale", async () => {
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
      typicalAmount: 450,
    };
    const month = { ...entries, expenseAmounts: { rent: 450 } };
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
      rent: reconciliationExpenseToFirebase({ ...rent, typicalAmount: 550 }),
    };
    vi.mocked(listLedgerMonthFigures).mockResolvedValue(noBuy);
    expect(await recommendation()).toMatchObject({
      change: "different",
      recommendedAmount: 0,
    });
  });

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
