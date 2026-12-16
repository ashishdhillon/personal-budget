import { TRADE_EXPLANATION_COPY as COPY } from "@/components/investments/copy";
import { currencyFormatter } from "@/lib/formatters";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";

const money = (amount: number) => currencyFormatter.format(Math.abs(amount));

function marginSentence(margin: number): string {
  if (margin > 0) return COPY.marginAhead(money(margin));
  if (margin < 0) return COPY.marginBehind(money(margin));
  return COPY.marginEven;
}

function ledgersSentence(ledgerTarget: number): string {
  if (ledgerTarget > 0) return COPY.ledgersBuy(money(ledgerTarget));
  if (ledgerTarget < 0) return COPY.ledgersSell(money(ledgerTarget));
  return COPY.ledgersNone;
}

function outcome(amount: number): string {
  if (amount > 0) return COPY.outcome.buy(money(amount));
  if (amount < 0) return COPY.outcome.sell(money(amount));
  return COPY.outcome.hold;
}

/**
 * How far investments are ahead once the ledgers' month counts. The figure
 * leaves out money already invested this month, so say so when there is some.
 */
function aheadSentence({ ahead, alreadyInvestedThisMonth }: TradeBreakdown) {
  if (alreadyInvestedThisMonth > 0) {
    return ahead > 0
      ? COPY.aheadBeforeInvesting(money(ahead))
      : COPY.notAheadBeforeInvesting;
  }
  return ahead > 0
    ? COPY.aheadAfterLedgers(money(ahead))
    : COPY.notAheadAfterLedgers;
}

/**
 * The figures the rule that decided the trade turns on, then the rule and what
 * it leads to.
 */
function ruleSentences(trade: TradeBreakdown): string[] {
  const result = outcome(trade.amount);
  switch (trade.rule) {
    case "aggressiveBuy":
      return [COPY.rule.aggressiveBuy(result)];
    case "aggressiveSale":
      return [
        trade.cashGap > 0
          ? COPY.cashShort(money(trade.cashGap))
          : COPY.cashCovered,
        aheadSentence(trade),
        COPY.rule.aggressiveSale(result),
      ];
    case "conservativeBuy":
    case "conservativeSale":
      return [aheadSentence(trade), COPY.rule[trade.rule](result)];
    case "balancedBuy":
    case "balancedNone":
    case "balancedSale":
      return [COPY.rule[trade.rule](result)];
    case "noLedgers":
      return [];
  }
}

/**
 * How the month's trade was reached under its posture, sentence by sentence, from
 * the figures and rule `recommendTrade` worked it out with.
 */
export function explainTrade(trade: TradeBreakdown): string[] {
  const { alreadyInvestedThisMonth, ledgerTarget, margin } = trade;
  if (ledgerTarget === undefined) return [COPY.noLedgers];
  return [
    ledgersSentence(ledgerTarget),
    marginSentence(margin),
    ...(alreadyInvestedThisMonth > 0
      ? [COPY.alreadyInvested(money(alreadyInvestedThisMonth))]
      : []),
    ...ruleSentences(trade),
  ];
}
