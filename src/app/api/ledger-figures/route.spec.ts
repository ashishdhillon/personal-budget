import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/ledger-figures", () => ({
  listLedgerMonthFigures: vi.fn(),
}));

import { GET } from "@/app/api/ledger-figures/route";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";

function makeRequest(query: string): NextRequest {
  return new NextRequest(`http://localhost/api/ledger-figures${query}`);
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(listLedgerMonthFigures).mockResolvedValue([]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/ledger-figures", () => {
  it("rejects a missing month", async () => {
    const response = await GET(makeRequest(""), undefined);
    expect(response.status).toBe(400);
  });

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
    expect(vi.mocked(listLedgerMonthFigures).mock.calls).toEqual([
      [
        "uid-1",
        {
          start: new Date("2026-12-01T00:00:00.000Z"),
          end: new Date("2027-01-01T00:00:00.000Z"),
        },
      ],
    ]);
  });

  it("returns the month and its ledger figures", async () => {
    const figures = [makeLedgerMonthFigures()];
    vi.mocked(listLedgerMonthFigures).mockResolvedValue(figures);
    const response = await GET(makeRequest("?month=2026-12"), undefined);
    expect(await response.json()).toEqual({
      month: "2026-12",
      ledgers: figures,
    });
  });
});
