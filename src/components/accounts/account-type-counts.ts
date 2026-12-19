import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";

/** Most to least liquid: the order the account types are counted in. */
const TIER_ORDER = [
  ReconciliationAccountTier.ShortTerm,
  ReconciliationAccountTier.Reserve,
  ReconciliationAccountTier.LongTerm,
  ReconciliationAccountTier.Investment,
];

/** How many accounts there are of each type that has any. */
export function accountTypeCounts(
  accounts: Pick<ReconciliationAccount, "tier">[],
) {
  return TIER_ORDER.map((tier) => ({
    count: accounts.filter((account) => account.tier === tier).length,
    tier,
  })).filter(({ count }) => count > 0);
}
