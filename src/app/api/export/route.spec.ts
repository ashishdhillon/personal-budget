import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/user-export", () => ({
  exportUserData: vi.fn(),
}));

import { GET } from "@/app/api/export/route";
import {
  type DataExport,
  DataExportTooLargeError,
} from "@/lib/data-export/format";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { exportUserData } from "@/server/data/user-export";

const EXPORTED: DataExport = {
  data: { budgetLedgers: { "ledger-1": { name: "Groceries" } } },
  exportedAt: "2026-12-16T18:00:00.000Z",
  format: "personal-budget-export",
  version: 1,
};

function makeRequest(): NextRequest {
  return new NextRequest("http://localhost/api/export");
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(exportUserData).mockResolvedValue({
    exported: EXPORTED,
    text: JSON.stringify(EXPORTED, null, 2),
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/export", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(makeRequest(), undefined);
    expect(response.status).toBe(401);
  });

  it("does not read any data without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    await GET(makeRequest(), undefined);
    expect(exportUserData).not.toHaveBeenCalled();
  });

  it("exports the caller's own data", async () => {
    await GET(makeRequest(), undefined);
    expect(vi.mocked(exportUserData).mock.calls[0]?.[0]).toBe("uid-1");
  });

  it("returns the export as the body", async () => {
    const response = await GET(makeRequest(), undefined);
    expect(await response.json()).toEqual(EXPORTED);
  });

  it("serves the body as a file download", async () => {
    const response = await GET(makeRequest(), undefined);
    expect(response.headers.get("content-disposition")).toMatch(
      /^attachment; filename="personal-budget-export-\d{4}-\d{2}-\d{2}-\d{4}Z\.json"$/,
    );
  });

  it("refuses an export too large to serve with 413", async () => {
    vi.mocked(exportUserData).mockRejectedValue(
      new DataExportTooLargeError(5_000_000),
    );
    const response = await GET(makeRequest(), undefined);
    expect(response.status).toBe(413);
  });

  it("is never cached", async () => {
    const response = await GET(makeRequest(), undefined);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
