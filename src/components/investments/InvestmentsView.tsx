"use client";

import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { currencyFormatter } from "@/lib/formatters";
import {
  computeCurrentAllocation,
  type HoldingSnapshot,
} from "@/lib/reconciliation/current-allocation";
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
  /** The latest saved holding balances; undefined until a month is saved. */
  holdingSnapshot?: HoldingSnapshot;
  isLoading: boolean;
  isSavingPosture?: boolean;
  ledgerFigures: LedgerMonthFigures[];
  loadFailed?: boolean;
  onAddHolding: () => void;
  onDeleteHolding: (holding: InvestmentAccount) => void;
  onEditHolding: (holding: InvestmentAccount) => void;
  onPostureChange: (posture: Posture) => void;
  posture: Posture;
  postureError?: string;
  /** The figures shown are the last good ones and may be out of date. */
  refreshFailed?: boolean;
  summary: InvestmentsSummary;
}

export function InvestmentsView({
  accounts,
  holdingSnapshot,
  isLoading,
  isSavingPosture = false,
  ledgerFigures,
  loadFailed = false,
  onAddHolding,
  onDeleteHolding,
  onEditHolding,
  onPostureChange,
  posture,
  postureError,
  refreshFailed = false,
  summary,
}: InvestmentsViewProps) {
  const hasLedgers = ledgerFigures.length > 0;
  const hasAccounts = accounts.length > 0;
  const allocation = computeCurrentAllocation(accounts, holdingSnapshot);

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
          <CardContent role="alert" className="pt-6 text-sm text-destructive">
            {INVESTMENTS_VIEW_COPY.loadFailed}
          </CardContent>
        </Card>
      )}

      {refreshFailed && (
        <Card>
          <CardContent role="alert" className="pt-6 text-sm text-destructive">
            {INVESTMENTS_VIEW_COPY.refreshFailed}
          </CardContent>
        </Card>
      )}

      {!loadFailed && !hasLedgers && (
        <Card>
          <CardContent className="pt-6 text-sm">
            <Link href="/ledgers" className="text-primary hover:underline">
              {INVESTMENTS_VIEW_COPY.noLedgers}
            </Link>
          </CardContent>
        </Card>
      )}

      {!loadFailed && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {hasLedgers && (
            <RecommendationCard
              buysTotal={summary.buysTotal}
              change={summary.recommendation?.change}
              recommendedAmount={summary.recommendation?.recommendedAmount}
              sellsTotal={summary.sellsTotal}
            />
          )}
          <PostureCard
            error={postureError}
            isSaving={isSavingPosture}
            margin={hasLedgers ? summary.recommendation?.margin : undefined}
            onPostureChange={onPostureChange}
            posture={posture}
          />
        </div>
      )}

      {!loadFailed && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AllocationDashboardView
            accounts={accounts}
            allocation={allocation}
            onAdd={onAddHolding}
            onDelete={onDeleteHolding}
            onEdit={onEditHolding}
          />
          {hasLedgers && hasAccounts && (
            <HoldingSplitView
              isBuy={(summary.recommendation?.recommendedAmount ?? 0) > 0}
              rows={summary.recommendation?.holdingSplit}
            />
          )}
        </div>
      )}

      {!loadFailed && hasLedgers && (
        <MonthlyAggregationSummaryView rows={ledgerFigures} />
      )}
    </div>
  );
}
