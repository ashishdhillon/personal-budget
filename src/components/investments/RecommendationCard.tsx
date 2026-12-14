"use client";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { SetupChange } from "@/lib/reconciliation/investments-summary";

import { RECOMMENDATION_CARD_COPY } from "./copy";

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
}

export function RecommendationCard({
  buysTotal,
  change,
  recommendedAmount,
  sellsTotal,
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

  return (
    <Card className="flex flex-col gap-2 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {RECOMMENDATION_CARD_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-0">
        <p className="text-2xl font-bold tabular-nums">{headline}</p>
        <p className="text-sm text-muted-foreground">
          {RECOMMENDATION_CARD_COPY.buysAndSells(
            currencyFormatter.format(buysTotal),
            currencyFormatter.format(sellsTotal),
          )}
        </p>
        {(isUnknown || change !== undefined) && (
          <p className="text-sm">
            <Link href="/reconcile" className="text-primary hover:underline">
              {change === undefined
                ? RECOMMENDATION_CARD_COPY.notSaved
                : RECOMMENDATION_CARD_COPY.changed[change]}
            </Link>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
