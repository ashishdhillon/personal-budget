import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";

const STORED: Record<string, unknown> = {
  "users/uid-1/budgetLedgers": {
    a: { name: "Primary", cashCap: 100 },
    b: { name: "Travel", cashCap: 100 },
  },
};

async function readTransactionsWithTwoLedgers(): Promise<string[]> {
  const paths: string[] = [];
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => {
      paths.push(path);
      const value = STORED[path];
      return Promise.resolve({
        exists: () => value !== undefined,
        val: () => value,
      });
    },
  });
  vi.mocked(getAdminDatabase).mockReturnValue({
    ref: (path: string) => makeRef(path),
  } as never);
  await listLedgerMonthFigures("uid-1", monthBounds("2026-12")!);
  return paths;
}

describe("listLedgerMonthFigures — database reads", () => {
  it("reads the transactions subtree exactly once", async () => {
    const paths = await readTransactionsWithTwoLedgers();
    expect(
      paths.filter((p) => p === "users/uid-1/budgetLedgerTransactions"),
    ).toHaveLength(1);
  });

  it("never reads a single ledger's transactions", async () => {
    const paths = await readTransactionsWithTwoLedgers();
    expect(
      paths.filter((p) =>
        p.startsWith("users/uid-1/budgetLedgerTransactions/"),
      ),
    ).toEqual([]);
  });
});
