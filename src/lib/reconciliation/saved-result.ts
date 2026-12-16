import { calculateCashGap } from "@/lib/reconciliation/cash-gap";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { calculateTierTransfers } from "@/lib/reconciliation/tier-transfers";

/**
 * Completes a result saved before the cash gap was stored. Those results showed
 * a shortfall as a negative long-term target and could move money that wasn't
 * there, so this works out the gap, long-term target, unallocated cash and
 * transfers from the saved figures by today's rules. Long-term floats weren't
 * counted or saved then, so the long-term minimum is only the ledgers' cash,
 * which those results didn't keep from going below zero.
 */
export function withCashGap(
  saved: Omit<ReconciliationResult, "cashGap">,
): ReconciliationResult {
  const { cashBalances, ledgerCash, recommendedInvestment, tierTargets } =
    saved;
  const longTermMinimum = Math.max(0, ledgerCash);
  const targets = {
    ...tierTargets,
    longTerm: Math.max(tierTargets.longTerm, longTermMinimum),
  };
  return {
    ...saved,
    cashGap: calculateCashGap({
      availableCash:
        tierTargets.shortTerm + tierTargets.reserve + tierTargets.longTerm,
      longTermMinimum,
      reserveTarget: tierTargets.reserve,
      shortTermTarget: tierTargets.shortTerm,
    }),
    tierTargets: targets,
    tierTransfers: calculateTierTransfers({
      currentBalances: cashBalances,
      recommendedInvestment,
      targets,
    }),
    unallocatedCash: targets.longTerm - longTermMinimum,
  };
}
