import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("@/server/data/ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import { reconciliationToFirebase } from "@/lib/firebase/schema/reconciliations";
import {
  makeLedgerMonthFigures,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import {
  getReconciliationPosture,
  listInvestmentAccounts,
} from "@/server/data/investments";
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
