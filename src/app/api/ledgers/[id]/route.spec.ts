import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/ledgers", () => ({
  deleteLedger: vi.fn(),
  getLedger: vi.fn(),
  updateLedger: vi.fn(),
}));

import { PATCH } from "@/app/api/ledgers/[id]/route";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { getLedger, updateLedger } from "@/server/data/ledgers";

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

function makeRequest(body: string): NextRequest {
  return new NextRequest("http://localhost/api/ledgers/savings", {
    body,
    method: "PATCH",
  });
}

const capChange = JSON.stringify({ cashCap: 500, changedOn: "2026-03-05" });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-03-05T12:00:00.000Z") });
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(getLedger).mockResolvedValue({
    cashCap: 200,
    id: "savings",
    name: "Savings",
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("PATCH /api/ledgers/[id]", () => {
  it("saves a cash cap change with the day it is made", async () => {
    await PATCH(makeRequest(capChange), context("savings"));
    expect(updateLedger).toHaveBeenCalledExactlyOnceWith("uid-1", "savings", {
      cashCap: 500,
      changedOn: "2026-03-05",
    });
  });

  it("rejects a cash cap change without the day it is made", async () => {
    const response = await PATCH(
      makeRequest(JSON.stringify({ cashCap: 500 })),
      context("savings"),
    );
    expect(response.status).toBe(400);
  });
});
