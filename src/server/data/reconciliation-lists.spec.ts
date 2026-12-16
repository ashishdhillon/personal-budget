import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  listReconciliationAccounts,
  listReconciliationExpenses,
} from "@/server/data/reconciliation-lists";

const get = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  ref.mockReturnValue({ get });
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("listReconciliationAccounts", () => {
  it("scopes the query to the caller's accounts", async () => {
    get.mockResolvedValue({ exists: () => false });
    await listReconciliationAccounts("uid-1");
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliationAccounts");
  });

  it("returns an empty array when there are no accounts", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await listReconciliationAccounts("uid-1")).toEqual([]);
  });

  it("maps stored accounts to domain accounts", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "acct-a": { name: "Checking", targetFloat: 1500, tier: "short-term" },
      }),
    });
    expect(await listReconciliationAccounts("uid-1")).toEqual([
      {
        id: "acct-a",
        name: "Checking",
        targetFloat: 1500,
        tier: ReconciliationAccountTier.ShortTerm,
      },
    ]);
  });
});

describe("listReconciliationExpenses", () => {
  it("scopes the query to the caller's expenses", async () => {
    get.mockResolvedValue({ exists: () => false });
    await listReconciliationExpenses("uid-1");
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliationExpenses");
  });

  it("returns an empty array when there are no expenses", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await listReconciliationExpenses("uid-1")).toEqual([]);
  });

  it("maps stored expenses to domain expenses", async () => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({
        "exp-a": {
          name: "Rent",
          type: "statement-balance",
          typicalAmount: 1800,
        },
      }),
    });
    expect(await listReconciliationExpenses("uid-1")).toEqual([
      {
        id: "exp-a",
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1800,
      },
    ]);
  });
});
