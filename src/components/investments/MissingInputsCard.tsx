"use client";

import Link from "next/link";

import {
  MISSING_INPUTS_CARD_COPY,
  RECOMMENDATION_CARD_COPY,
} from "@/components/investments/copy";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { MissingInput } from "@/lib/reconciliation/investments-summary";

export interface MissingInputsCardProps {
  buysTotal: number;
  missing: MissingInput;
  sellsTotal: number;
}

// A holding is added on the Investments page itself, below this card.
const HREF: Record<MissingInput, string | undefined> = {
  balances: "/reconcile",
  cashAccounts: "/accounts",
  holdings: undefined,
};

/**
 * Stands in for the recommendation until the month has what it needs, and
 * says where to add it. The ledgers' buys and sells don't depend on it, so they
 * still show.
 */
export function MissingInputsCard({
  buysTotal,
  missing,
  sellsTotal,
}: MissingInputsCardProps) {
  const copy = MISSING_INPUTS_CARD_COPY[missing];
  const href = HREF[missing];

  return (
    <Card className="flex flex-col gap-2 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {href === undefined ? (
            copy.title
          ) : (
            <Link href={href} className="text-primary hover:underline">
              {copy.title}
            </Link>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-0">
        <p className="text-sm">{copy.description}</p>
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
