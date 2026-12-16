import { Posture } from "@/lib/firebase/schema/investments";
import { toCents } from "@/lib/reconciliation/to-cents";

export interface TradeRecommendationInput {
  /** Contributions already made to investment holdings this month. */
  alreadyInvestedThisMonth: number;
  /** Cash missing before any trade: see `calculateCashGap`. */
  cashGap: number;
  /**
   * What the ledgers call for this month: a buy (+) or a sale (−). Undefined
   * when there are no ledgers.
   */
  ledgerTarget: number | undefined;
  /**
   * Holdings less this month's contributions, minus the ledgers' month-start
   * investment portions: the market movement.
   */
  margin: number;
  posture: Posture;
}

/** Which posture rule decided a trade; see `recommendTrade`. */
export const TRADE_RULES = [
  "aggressiveBuy",
  "aggressiveSale",
  "balancedBuy",
  "balancedNone",
  "balancedSale",
  "conservativeBuy",
  "conservativeSale",
  "noLedgers",
] as const;
export type TradeRule = (typeof TRADE_RULES)[number];

/** Only a trade with no ledgers has no ledger target. */
export function ruleMatchesLedgers({
  ledgerTarget,
  rule,
}: Pick<TradeBreakdown, "ledgerTarget" | "rule">): boolean {
  return (ledgerTarget === undefined) === (rule === "noLedgers");
}

/**
 * A month's recommended trade and the figures it was worked out from, in whole
 * cents, so the trade can be explained with the calculation's own numbers.
 */
export interface TradeBreakdown {
  /**
   * How far investments would be above the ledgers' month-end investment
   * portions had nothing been invested yet this month; zero when not ahead.
   */
  ahead: number;
  alreadyInvestedThisMonth: number;
  /** Still to buy (+) or to sell (−). */
  amount: number;
  /** Cash missing before any trade. */
  cashGap: number;
  /** What the ledgers call for: a buy (+) or a sale (−); absent without ledgers. */
  ledgerTarget?: number;
  /**
   * Holdings less this month's contributions, minus the ledgers' month-start
   * investment portions: ahead (+) or behind (−) before this month's trades.
   */
  margin: number;
  posture: Posture;
  /** The branch of the posture's rule that decided the trade. */
  rule: TradeRule;
}

/**
 * The month's recommended trade under a posture: still to buy (+) or to sell
 * (−), in whole cents, with the figures behind it.
 *
 * - Aggressive buys all the ledgers call for, even if that leaves cash short,
 *   and never sells in a month they call for a buy, even once it is made. In
 *   other months it sells only what cash needs and investments can spare: the
 *   smaller of the cash gap and the amount ahead.
 * - Balanced buys what the ledgers call for, but only up to their balances, so
 *   being ahead means a smaller buy. It sells only when the ledgers call for it,
 *   and less when behind.
 * - Conservative buys the same way. It sells everything ahead, and never less
 *   than the ledgers call for.
 *
 * Being behind never makes a buy larger than the ledgers call for.
 *
 * "Ahead" is how far investments would be above the ledgers' month-end
 * investment portions had nothing been invested yet this month. Money already
 * invested only reduces a buy, to zero at most: nobody is told to undo a
 * purchase they just made. A gain held back this way counts as ahead next month.
 *
 * Without any ledgers there is nothing to be ahead of, so no posture trades.
 */
export function recommendTrade({
  alreadyInvestedThisMonth,
  cashGap,
  ledgerTarget: exactLedgerTarget,
  margin,
  posture,
}: TradeRecommendationInput): TradeBreakdown {
  const figures = {
    alreadyInvestedThisMonth: toCents(alreadyInvestedThisMonth),
    cashGap: toCents(cashGap),
    margin: toCents(margin),
    posture,
  };
  if (exactLedgerTarget === undefined) {
    return { ...figures, ahead: 0, amount: 0, rule: "noLedgers" };
  }

  // Float dust must not decide whether the ledgers call for a buy or a sale.
  const ledgerTarget = toCents(exactLedgerTarget);
  // The margin is measured from the month's start, without contributions, so
  // take off the trade the ledgers call for.
  const ahead = Math.max(0, toCents(margin - ledgerTarget));
  const buyOffset = posture === Posture.Aggressive ? 0 : Math.max(0, margin);
  const buy = toCents(
    Math.max(0, ledgerTarget - buyOffset - alreadyInvestedThisMonth),
  );

  const { amount, rule } = decide();
  return { ...figures, ahead, amount, ledgerTarget, rule };

  // Each posture's rule, and the trade it leads to.
  function decide(): { amount: number; rule: TradeRule } {
    switch (posture) {
      case Posture.Aggressive:
        return ledgerTarget > 0
          ? { amount: buy, rule: "aggressiveBuy" }
          : {
              amount: 0 - toCents(Math.min(cashGap, ahead)),
              rule: "aggressiveSale",
            };
      case Posture.Conservative:
        return {
          amount: buy - Math.max(ahead, -ledgerTarget, 0),
          rule: ledgerTarget > 0 ? "conservativeBuy" : "conservativeSale",
        };
      case Posture.Balanced:
        return ledgerTarget > 0
          ? { amount: buy, rule: "balancedBuy" }
          : ledgerTarget < 0
            ? {
                amount: toCents(
                  Math.min(0, ledgerTarget - Math.min(0, margin)),
                ),
                rule: "balancedSale",
              }
            : { amount: 0, rule: "balancedNone" };
    }
  }
}
