"use client";

import { RECOMMENDATION_CARD_COPY } from "@/components/investments/copy";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";

export interface RecommendationCardProps {
  buysTotal: number;
  /** The month's buy (positive) or sell (negative). */
  recommendedAmount: number;
  sellsTotal: number;
  /** The figures the trade was worked out from. */
  trade?: TradeBreakdown;
}

export function RecommendationCard({
  buysTotal,
  recommendedAmount,
  sellsTotal,
  trade,
}: RecommendationCardProps) {
  const magnitude = currencyFormatter.format(Math.abs(recommendedAmount));
  const headline =
    recommendedAmount > 0
      ? RECOMMENDATION_CARD_COPY.buy(magnitude)
      : recommendedAmount < 0
        ? RECOMMENDATION_CARD_COPY.sell(magnitude)
        : RECOMMENDATION_CARD_COPY.hold;

  return (
    <Card className="flex flex-col gap-2 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {RECOMMENDATION_CARD_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-0">
        <p className="text-2xl font-bold tabular-nums">{headline}</p>
        {trade !== undefined && (
          <p className="text-sm">{explainTrade(trade).join(" ")}</p>
        )}
        <p className="text-sm text-muted-foreground">
          {RECOMMENDATION_CARD_COPY.buysAndSells(
            currencyFormatter.format(buysTotal),
            currencyFormatter.format(sellsTotal),
          )}
        </p>
      </CardContent>
    </Card>
  );
}
