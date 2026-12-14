import type { Ledger } from "@/lib/types";

/**
 * Whether a ledger's cash/investment split means anything yet: it has a cash
 * cap (so deposits can overflow into investments), or its investment balance is
 * already non-zero in either direction. Until then the UI shows one balance.
 */
export function hasInvestmentSplit({
  cashCap,
  investmentBalance,
}: Pick<Ledger, "cashCap" | "investmentBalance">): boolean {
  return cashCap !== undefined || investmentBalance !== 0;
}
