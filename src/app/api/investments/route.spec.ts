import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/investments", () => ({
  getInvestmentsSummary: vi.fn(),
}));

import { GET } from "@/app/api/investments/route";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeLedgerMonthFigures,
} from "@/lib/reconciliation/fixtures";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { getInvestmentsSummary } from "@/server/data/investments";

const DATA = {
  accounts: [makeInvestmentAccount()],
  ledgerFigures: [makeLedgerMonthFigures()],
  posture: Posture.Conservative,
  summary: makeInvestmentsSummary(),
};

function makeRequest(query: string): NextRequest {
  return new NextRequest(`http://localhost/api/investments${query}`);
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(getInvestmentsSummary).mockResolvedValue(DATA);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/investments", () => {
  it("rejects a malformed month", async () => {
    const response = await GET(makeRequest("?month=2026-13"), undefined);
    expect(response.status).toBe(400);
  });

  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(makeRequest("?month=2026-12"), undefined);
    expect(response.status).toBe(401);
  });

  it("queries the caller's figures for the month's UTC bounds", async () => {
    await GET(makeRequest("?month=2026-12"), undefined);
    expect(vi.mocked(getInvestmentsSummary).mock.calls).toEqual([
      [
        "uid-1",
        "2026-12",
        {
          start: new Date("2026-12-01T00:00:00.000Z"),
          end: new Date("2027-01-01T00:00:00.000Z"),
        },
      ],
    ]);
  });

  it("returns the month and its figures", async () => {
    const response = await GET(makeRequest("?month=2026-12"), undefined);
    expect(await response.json()).toEqual({ month: "2026-12", ...DATA });
  });
});
