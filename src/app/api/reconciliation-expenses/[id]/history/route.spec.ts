import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/expense-history", () => ({
  readExpenseHistory: vi.fn(),
}));

import { GET } from "@/app/api/reconciliation-expenses/[id]/history/route";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import {
  type ExpenseHistoryRead,
  readExpenseHistory,
} from "@/server/data/expense-history";

const READ: ExpenseHistoryRead = {
  average: 131,
  expense: {
    id: "electric",
    name: "Electric Bill",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 120,
  },
  months: [{ amount: 131, estimated: false, month: "2026-11" }],
};

function getHistory(month = "2026-11") {
  return GET(
    new NextRequest(
      `http://localhost/api/reconciliation-expenses/electric/history?month=${month}`,
    ),
    { params: Promise.resolve({ id: "electric" }) },
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(readExpenseHistory).mockResolvedValue(READ);
});

describe("GET /api/reconciliation-expenses/{id}/history", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    expect((await getHistory()).status).toBe(401);
  });

  it("returns 400 for a malformed month", async () => {
    expect((await getHistory("2026-13")).status).toBe(400);
  });

  it("returns 404 for an expense that doesn't exist", async () => {
    vi.mocked(readExpenseHistory).mockResolvedValue(undefined);
    expect((await getHistory()).status).toBe(404);
  });

  it("reads the caller's expense up to the month", async () => {
    await getHistory();
    expect(vi.mocked(readExpenseHistory).mock.calls[0]?.slice(0, 3)).toEqual([
      "uid-1",
      "electric",
      "2026-11",
    ]);
  });

  it("returns the history", async () => {
    expect(await (await getHistory()).json()).toEqual(READ);
  });
});
