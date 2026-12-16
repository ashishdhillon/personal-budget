import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/reconciliation-lists", () => ({
  listReconciliationAccounts: vi.fn(),
}));

import { GET } from "@/app/api/reconciliation-accounts/route";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { listReconciliationAccounts } from "@/server/data/reconciliation-lists";

const ACCOUNTS = [
  {
    id: "acct-a",
    name: "Checking",
    targetFloat: 1500,
    tier: ReconciliationAccountTier.ShortTerm,
  },
];

function makeRequest(): NextRequest {
  return new NextRequest("http://localhost/api/reconciliation-accounts");
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(listReconciliationAccounts).mockResolvedValue(ACCOUNTS);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/reconciliation-accounts", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(makeRequest(), undefined);
    expect(response.status).toBe(401);
  });

  it("lists the caller's accounts", async () => {
    await GET(makeRequest(), undefined);
    expect(vi.mocked(listReconciliationAccounts).mock.calls).toEqual([
      ["uid-1"],
    ]);
  });

  it("returns the accounts", async () => {
    const response = await GET(makeRequest(), undefined);
    expect(await response.json()).toEqual({ accounts: ACCOUNTS });
  });
});
