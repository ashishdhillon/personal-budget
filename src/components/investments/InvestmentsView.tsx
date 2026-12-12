"use client";

import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { currencyFormatter } from "@/lib/formatters";
import type { InvestmentsSummary } from "@/lib/reconciliation/investments-summary";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";

import { AllocationDashboardView } from "./AllocationDashboardView";
import { INVESTMENTS_VIEW_COPY } from "./copy";
import { HoldingSplitView } from "./HoldingSplitView";
import { MonthlyAggregationSummaryView } from "./MonthlyAggregationSummaryView";
import { PostureCard } from "./PostureCard";
import { RecommendationCard } from "./RecommendationCard";

export interface InvestmentsViewProps {
  accounts: InvestmentAccount[];
  isLoading: boolean;
  ledgerFigures: LedgerMonthFigures[];
  loadFailed?: boolean;
  posture: Posture;
  summary: InvestmentsSummary;
}

export function InvestmentsView({
  accounts,
  isLoading,
  ledgerFigures,
  loadFailed = false,
  posture,
  summary,
}: InvestmentsViewProps) {
  const hasLedgers = ledgerFigures.length > 0;
  const hasAccounts = accounts.length > 0;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-32 animate-pulse rounded bg-muted" />
          <div className="h-32 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-48 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {INVESTMENTS_VIEW_COPY.title}
        </h1>
        {!loadFailed && hasLedgers && (
          <p className="mt-1 text-sm text-muted-foreground">
            {INVESTMENTS_VIEW_COPY.titleSummary(
              currencyFormatter.format(summary.totalInvested),
              ledgerFigures.length,
            )}
          </p>
        )}
      </div>

      {loadFailed && (
        <Card>
          <CardContent className="text-sm text-destructive">
            {INVESTMENTS_VIEW_COPY.loadFailed}
          </CardContent>
        </Card>
      )}

      {!loadFailed && (!hasLedgers || !hasAccounts) && (
        <Card>
          <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
            {!hasLedgers && (
              <p>
                <Link href="/ledgers" className="text-primary hover:underline">
                  {INVESTMENTS_VIEW_COPY.noLedgers}
                </Link>
              </p>
            )}
            {!hasAccounts && (
              <p>{INVESTMENTS_VIEW_COPY.noInvestmentAccounts}</p>
            )}
          </CardContent>
        </Card>
      )}

      {!loadFailed && hasLedgers && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RecommendationCard
            buysTotal={summary.buysTotal}
            marginPending={summary.marginPending}
            recommendedAmount={summary.recommendedAmount}
            sellsTotal={summary.sellsTotal}
          />
          <PostureCard margin={summary.margin} posture={posture} />
        </div>
      )}

      {!loadFailed && hasAccounts && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AllocationDashboardView accounts={accounts} />
          {hasLedgers && <HoldingSplitView rows={summary.holdingSplit} />}
        </div>
      )}

      {!loadFailed && hasLedgers && (
        <MonthlyAggregationSummaryView rows={ledgerFigures} />
      )}
    </div>
  );
}
