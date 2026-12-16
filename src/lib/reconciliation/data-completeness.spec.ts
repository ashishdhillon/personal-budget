import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { checkDataCompleteness } from "@/lib/reconciliation/data-completeness";

function makeAccount(id: string) {
  return {
    id,
    name: `Account ${id}`,
    tier: ReconciliationAccountTier.ShortTerm,
  };
}

describe("checkDataCompleteness — complete inputs", () => {
  it("returns isComplete true when every account has a balance", () => {
    const result = checkDataCompleteness({
      accountBalances: { a1: 1000, a2: 2000 },
      accounts: [makeAccount("a1"), makeAccount("a2")],
    });
    expect(result.isComplete).toBe(true);
  });

  it("returns empty missing arrays when all inputs are provided", () => {
    const result = checkDataCompleteness({
      accountBalances: { a1: 500 },
      accounts: [makeAccount("a1")],
    });
    expect(result.missingAccountIds).toEqual([]);
  });

  it("returns isComplete true when there are no accounts", () => {
    const result = checkDataCompleteness({
      accountBalances: {},
      accounts: [],
    });
    expect(result.isComplete).toBe(true);
  });
});

describe("checkDataCompleteness — missing account balances", () => {
  it("returns isComplete false when an account has no balance entry", () => {
    const result = checkDataCompleteness({
      accountBalances: {},
      accounts: [makeAccount("a1")],
    });
    expect(result.isComplete).toBe(false);
  });

  it("returns isComplete false when an account balance is explicitly undefined", () => {
    const result = checkDataCompleteness({
      accountBalances: { a1: undefined },
      accounts: [makeAccount("a1")],
    });
    expect(result.isComplete).toBe(false);
  });

  it("lists missing account IDs in missingAccountIds", () => {
    const result = checkDataCompleteness({
      accountBalances: { a1: 100 },
      accounts: [makeAccount("a1"), makeAccount("a2"), makeAccount("a3")],
    });
    expect(result.missingAccountIds).toEqual(["a2", "a3"]);
  });

  it("does not flag accounts with a balance of zero as missing", () => {
    const result = checkDataCompleteness({
      accountBalances: { a1: 0 },
      accounts: [makeAccount("a1")],
    });
    expect(result.isComplete).toBe(true);
    expect(result.missingAccountIds).toEqual([]);
  });
});
