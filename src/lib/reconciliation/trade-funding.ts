import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";

/**
 * Whether Long-term cash covers the recommended buy it settles: as it is, only
 * once the recommended transfers are made, not even then, or not at all because
 * nothing can be moved in.
 */
export type BuyFunding =
  "afterTransfers" | "covered" | "short" | "shortAfterTransfers";

type TradeFigures = Pick<
  ReconciliationResult,
  "cashBalances" | "recommendedInvestment" | "tierTransfers"
>;

export function buyFunding({
  cashBalances,
  recommendedInvestment,
  tierTransfers,
}: TradeFigures): BuyFunding {
  const missing = toCents(recommendedInvestment - cashBalances.longTerm);
  if (missing <= 0) return "covered";

  // Long-term gives nothing away while it holds less than the buy.
  const transferredIn = tierTransfers
    .filter(({ to }) => to === ReconciliationAccountTier.LongTerm)
    .reduce((sum, { amount }) => sum + amount, 0);
  if (transferredIn === 0) return "short";
  return toCents(missing - transferredIn) <= 0
    ? "afterTransfers"
    : "shortAfterTransfers";
}

/** Whether the recommended transfers need cash the sale brings in. */
export function transfersNeedSale({
  cashBalances,
  tierTransfers,
}: Pick<TradeFigures, "cashBalances" | "tierTransfers">): boolean {
  const transferredOut = tierTransfers
    .filter(({ from }) => from === ReconciliationAccountTier.LongTerm)
    .reduce((sum, { amount }) => sum + amount, 0);
  return (
    transferredOut > 0 && toCents(transferredOut - cashBalances.longTerm) > 0
  );
}
