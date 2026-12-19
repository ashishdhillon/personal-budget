import { describe, expect, it } from "vitest";

import { accountTypeCounts } from "@/components/accounts/account-type-counts";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

describe("accountTypeCounts", () => {
  it("counts each type that has accounts, most liquid first", () => {
    expect(
      accountTypeCounts([
        { tier: ReconciliationAccountTier.Reserve },
        { tier: ReconciliationAccountTier.ShortTerm },
        { tier: ReconciliationAccountTier.Reserve },
      ]),
    ).toEqual([
      { count: 1, tier: ReconciliationAccountTier.ShortTerm },
      { count: 2, tier: ReconciliationAccountTier.Reserve },
    ]);
  });
});
