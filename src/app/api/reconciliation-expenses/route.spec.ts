import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/reconciliation-lists", () => ({
  listReconciliationExpenses: vi.fn(),
}));

import { GET } from "@/app/api/reconciliation-expenses/route";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { listReconciliationExpenses } from "@/server/data/reconciliation-lists";

const EXPENSES = [
  {
    id: "exp-a",
    name: "Rent",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 1800,
  },
];

function makeRequest(): NextRequest {
  return new NextRequest("http://localhost/api/reconciliation-expenses");
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(listReconciliationExpenses).mockResolvedValue(EXPENSES);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/reconciliation-expenses", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(makeRequest(), undefined);
    expect(response.status).toBe(401);
  });

  it("lists the caller's expenses", async () => {
    await GET(makeRequest(), undefined);
    expect(vi.mocked(listReconciliationExpenses).mock.calls).toEqual([
      ["uid-1"],
    ]);
  });

  it("returns the expenses", async () => {
    const response = await GET(makeRequest(), undefined);
    expect(await response.json()).toEqual({ expenses: EXPENSES });
  });
});
