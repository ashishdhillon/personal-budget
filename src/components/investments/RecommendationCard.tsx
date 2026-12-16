"use client";

import Link from "next/link";

import { RECOMMENDATION_CARD_COPY } from "@/components/investments/copy";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { SetupChange } from "@/lib/reconciliation/investments-summary";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";

export interface RecommendationCardProps {
  buysTotal: number;
  /** How today's setup would change the saved recommendation, if it would. */
  change?: SetupChange;
  /**
   * The saved month's buy (positive) or sell (negative); undefined until the
   * month is saved with a complete result.
   */
  recommendedAmount: number | undefined;
  sellsTotal: number;
  /**
   * The figures the saved trade was worked out from; absent on months saved
   * before they were stored.
   */
  trade?: TradeBreakdown;
}

export function RecommendationCard({
  buysTotal,
  change,
  recommendedAmount,
  sellsTotal,
  trade,
}: RecommendationCardProps) {
  const isUnknown = recommendedAmount === undefined;
  const amount = recommendedAmount ?? 0;
  const magnitude = currencyFormatter.format(Math.abs(amount));
  const headline = isUnknown
    ? RECOMMENDATION_CARD_COPY.unknown
    : amount > 0
      ? RECOMMENDATION_CARD_COPY.buy(magnitude)
      : amount < 0
        ? RECOMMENDATION_CARD_COPY.sell(magnitude)
        : RECOMMENDATION_CARD_COPY.hold;
  const explanation =
    isUnknown || trade === undefined
      ? undefined
      : explainTrade(trade).join(" ");
  const reconcileNote =
    change !== undefined
      ? RECOMMENDATION_CARD_COPY.changed[change]
      : isUnknown
        ? RECOMMENDATION_CARD_COPY.notSaved
        : undefined;

  return (
    <Card className="flex flex-col gap-2 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {RECOMMENDATION_CARD_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-0">
        <p className="text-2xl font-bold tabular-nums">{headline}</p>
        {explanation !== undefined && <p className="text-sm">{explanation}</p>}
        <p className="text-sm text-muted-foreground">
          {RECOMMENDATION_CARD_COPY.buysAndSells(
            currencyFormatter.format(buysTotal),
            currencyFormatter.format(sellsTotal),
          )}
        </p>
        {reconcileNote !== undefined && (
          <p className="text-sm">
            <Link href="/reconcile" className="text-primary hover:underline">
              {reconcileNote}
            </Link>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
