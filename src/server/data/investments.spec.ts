import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));
vi.mock("./ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";

import {
  getInvestmentsSummary,
  getReconciliationPosture,
  listInvestmentAccounts,
} from "./investments";
import { listLedgerMonthFigures } from "./ledger-figures";

let stored: Record<string, unknown> = {};

beforeEach(() => {
  stored = {};
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => {
      const value = stored[path];
      return Promise.resolve({
        exists: () => value !== undefined,
        val: () => value ?? null,
      });
    },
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
      bonds: { name: "Bonds", currentPercent: 45, targetPercent: 40 },
    };
    expect(await listInvestmentAccounts("uid-1")).toEqual([
      { id: "bonds", name: "Bonds", currentPercent: 45, targetPercent: 40 },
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
    await getInvestmentsSummary("uid-1", DECEMBER);
    expect(vi.mocked(listLedgerMonthFigures).mock.calls).toEqual([
      ["uid-1", DECEMBER],
    ]);
  });

  it("summarizes the ledger figures", async () => {
    vi.mocked(listLedgerMonthFigures).mockResolvedValue([
      makeLedgerMonthFigures({ monthlyInvestmentTarget: 275 }),
    ]);
    const { summary } = await getInvestmentsSummary("uid-1", DECEMBER);
    expect(summary.recommendedAmount).toBe(275);
  });

  it("returns the stored investment accounts", async () => {
    stored["users/uid-1/investmentAccounts"] = {
      bonds: { name: "Bonds", currentPercent: 45, targetPercent: 40 },
    };
    const { accounts } = await getInvestmentsSummary("uid-1", DECEMBER);
    expect(accounts.map((a) => a.id)).toEqual(["bonds"]);
  });

  it("returns the stored posture alongside the summary", async () => {
    stored["users/uid-1/settings/reconciliationPosture"] = "aggressive";
    const { posture } = await getInvestmentsSummary("uid-1", DECEMBER);
    expect(posture).toBe(Posture.Aggressive);
  });
});
