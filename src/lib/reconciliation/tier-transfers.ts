import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { toCents } from "@/lib/reconciliation/to-cents";

/** Target cash balance for each tier, as produced by calculateTierTargets. */
export interface TierTargets {
  longTerm: number;
  reserve: number;
  shortTerm: number;
}

export interface TierCurrentBalances {
  longTerm: number;
  reserve: number;
  shortTerm: number;
}

export interface TierTransfer {
  amount: number;
  from: ReconciliationAccountTier;
  to: ReconciliationAccountTier;
}

export interface TierTransferInputs {
  currentBalances: TierCurrentBalances;
  /**
   * The recommended investment trade, which long-term cash settles: a buy (+)
   * uses it and a sale (−) adds to it.
   */
  recommendedInvestment: number;
  targets: TierTargets;
}

/** What a tier holds above its target; an overdrawn tier has nothing to give. */
function spareCash(balance: number, target: number): number {
  return Math.max(0, Math.min(balance, balance - target));
}

/**
 * Recommends cash transfers that bring the tiers toward their targets without
 * taking any tier below zero, so when cash is short they may cover only part.
 *
 * Short-term is funded first, then reserve. Each takes the other's surplus
 * before drawing on long-term, which gives all it holds after the recommended
 * trade: bills come before the cash the ledgers hold there. Surplus nobody
 * needs goes to long-term.
 */
export function calculateTierTransfers({
  currentBalances,
  recommendedInvestment,
  targets,
}: TierTransferInputs): TierTransfer[] {
  const { LongTerm, Reserve, ShortTerm } = ReconciliationAccountTier;
  const spare = {
    [LongTerm]: Math.max(0, currentBalances.longTerm - recommendedInvestment),
    [Reserve]: spareCash(currentBalances.reserve, targets.reserve),
    [ShortTerm]: spareCash(currentBalances.shortTerm, targets.shortTerm),
  };
  const needed = {
    [LongTerm]: Infinity,
    [Reserve]: Math.max(0, targets.reserve - currentBalances.reserve),
    [ShortTerm]: Math.max(0, targets.shortTerm - currentBalances.shortTerm),
  };
  const routes = [
    { from: Reserve, to: ShortTerm },
    { from: ShortTerm, to: Reserve },
    { from: LongTerm, to: ShortTerm },
    { from: LongTerm, to: Reserve },
    { from: ShortTerm, to: LongTerm },
    { from: Reserve, to: LongTerm },
  ] as const;

  return routes.flatMap(({ from, to }) => {
    const amount = toCents(Math.min(spare[from], needed[to]));
    spare[from] -= amount;
    needed[to] -= amount;
    return amount > 0 ? [{ amount, from, to }] : [];
  });
}
