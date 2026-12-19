import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/user-restore", () => ({
  restoreUserData: vi.fn(),
}));

import { POST } from "@/app/api/restore/route";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { restoreUserData } from "@/server/data/user-restore";

const DATA = { budgetLedgers: { "ledger-1": { name: "Groceries" } } };
const EXPORT_TEXT = JSON.stringify({
  data: DATA,
  exportedAt: "2026-12-16T18:00:00.000Z",
  format: "personal-budget-export",
  version: 1,
});

function jsonHeaders(body: string): Record<string, string> {
  return {
    "content-length": String(new TextEncoder().encode(body).byteLength),
    "content-type": "application/json",
  };
}

function makeRequest(
  body: string,
  headers: Record<string, string> = jsonHeaders(body),
): NextRequest {
  return new NextRequest("http://localhost/api/restore", {
    body,
    headers,
    method: "POST",
  });
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(restoreUserData).mockResolvedValue();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/restore", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await POST(makeRequest(EXPORT_TEXT), undefined);
    expect(response.status).toBe(401);
  });

  it("writes nothing without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    await POST(makeRequest(EXPORT_TEXT), undefined);
    expect(restoreUserData).not.toHaveBeenCalled();
  });

  it("restores the file's data into the caller's own tree", async () => {
    await POST(makeRequest(EXPORT_TEXT), undefined);
    expect(vi.mocked(restoreUserData).mock.calls).toEqual([["uid-1", DATA]]);
  });

  it("answers with the restored export's time", async () => {
    const response = await POST(makeRequest(EXPORT_TEXT), undefined);
    expect(await response.json()).toEqual({
      exportedAt: "2026-12-16T18:00:00.000Z",
    });
  });

  it("refuses a body that isn't sent as JSON, so a form can't post it", async () => {
    const response = await POST(
      makeRequest(EXPORT_TEXT, { "content-type": "text/plain" }),
      undefined,
    );
    expect(response.status).toBe(415);
  });

  it("refuses a body declared over the size limit", async () => {
    const response = await POST(
      makeRequest(EXPORT_TEXT, {
        "content-length": "4000001",
        "content-type": "application/json",
      }),
      undefined,
    );
    expect(response.status).toBe(413);
  });

  it("measures a body whose length isn't declared once it is read", async () => {
    const response = await POST(
      makeRequest(`"${"x".repeat(4_000_001)}"`, {
        "content-type": "application/json",
      }),
      undefined,
    );
    expect(response.status).toBe(413);
  });

  // A minified file can fit the limit and still restore data whose export,
  // indented and escaped, would not, leaving the account without a backup.
  it("refuses data too large to export once restored", async () => {
    const data: Record<string, number> = {};
    for (let index = 0; index < 300_000; index++) {
      data[`k${String(index)}`] = 1;
    }
    const body = JSON.stringify({
      data,
      exportedAt: "2026-12-16T18:00:00.000Z",
      format: "personal-budget-export",
      version: 1,
    });
    const response = await POST(makeRequest(body), undefined);
    expect(response.status).toBe(413);
  });

  it("refuses a body over the size limit that declared a smaller length", async () => {
    const response = await POST(
      makeRequest(`"${"x".repeat(4_000_001)}"`, jsonHeaders(EXPORT_TEXT)),
      undefined,
    );
    expect(response.status).toBe(413);
  });

  it("refuses a file that isn't an export with 400", async () => {
    const response = await POST(makeRequest("{}"), undefined);
    expect(response.status).toBe(400);
  });

  it("says why it refused a file", async () => {
    const response = await POST(makeRequest("{}"), undefined);
    expect(((await response.json()) as { problem: string }).problem).toBe(
      "not-an-export",
    );
  });

  it("names where a file's unstorable value is", async () => {
    const response = await POST(
      makeRequest(EXPORT_TEXT.replace('"ledger-1"', '"bad.key"')),
      undefined,
    );
    expect(
      ((await response.json()) as { unstorable: unknown }).unstorable,
    ).toEqual({
      path: ["data", "budgetLedgers", "bad.key"],
      reason: "bad-key",
    });
  });

  it("writes nothing for a file the database couldn't store", async () => {
    await POST(
      makeRequest(EXPORT_TEXT.replace('"ledger-1"', '"bad.key"')),
      undefined,
    );
    expect(restoreUserData).not.toHaveBeenCalled();
  });

  it("fails rather than answering success when the write fails", async () => {
    vi.mocked(restoreUserData).mockRejectedValue(new Error("write failed"));
    await expect(POST(makeRequest(EXPORT_TEXT), undefined)).rejects.toThrow(
      "write failed",
    );
  });

  it("writes nothing for a file that isn't an export", async () => {
    await POST(makeRequest("not json"), undefined);
    expect(restoreUserData).not.toHaveBeenCalled();
  });
});
