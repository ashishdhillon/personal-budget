"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { MISSING_INPUTS_CARD_COPY } from "@/components/investments/copy";
import { RECONCILE_RESULTS_VIEW_COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import { currencyFormatter } from "@/lib/formatters";
import { findMissingInput } from "@/lib/reconciliation/investments-summary";
import { formatReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";

export interface ReconcileCardProps {
  /** There is at least one cash account to enter a balance for. */
  hasCashAccounts: boolean;
  /** A holding couldn't be read, so `outcome` has no result. */
  hasUnreadableHolding?: boolean;
  isOutOfDate?: boolean;
  /** Last month's record, or the snapshot it closed with, can't be read. */
  isLastUnavailable?: boolean;
  /** Last month as it closed; undefined until it has. */
  lastClosed?: Pick<ClosedMonth, "outcome">;
  /** `YYYY-MM` */
  lastMonth: string;
  /** This month's outcome. */
  outcome: ReconciliationOutcome;
  status: DashboardCardStatus;
}

function currentFigure(
  outcome: ReconciliationOutcome,
  hasCashAccounts: boolean,
  hasUnreadableHolding: boolean,
): string {
  const { completeness, holdingsNeeded, result } = outcome;
  const missing = findMissingInput({ hasCashAccounts, holdingsNeeded });
  if (result !== undefined) {
    return result.cashGap > 0
      ? COPY.cashGap(currencyFormatter.format(result.cashGap))
      : COPY.unallocatedCash(currencyFormatter.format(result.unallocatedCash));
  }
  // Entering balances or adding a holding wouldn't bring the result back.
  if (hasUnreadableHolding) return COPY.unreadableHolding;
  return missing === "balances"
    ? COPY.balancesToEnter(
        completeness.missingAccountIds.length +
          outcome.missingCardIds.length +
          outcome.missingHoldingIds.length,
      )
    : MISSING_INPUTS_CARD_COPY[missing].title;
}

function lastResultLine(
  month: string,
  { outcome: { result } }: Pick<ClosedMonth, "outcome">,
): string {
  const monthName = formatReconciliationMonth(month);
  if (result === undefined) return COPY.closedWithoutResult(monthName);
  // A gap comes first, as in this month's figure.
  if (result.cashGap > 0) {
    return COPY.lastResult.cashGap(
      monthName,
      currencyFormatter.format(result.cashGap),
    );
  }
  const trade = toCents(result.recommendedInvestment);
  const amount = currencyFormatter.format(Math.abs(trade));
  return trade > 0
    ? COPY.lastResult.toInvest(monthName, amount)
    : trade < 0
      ? COPY.lastResult.toSell(monthName, amount)
      : COPY.lastResult.none(monthName);
}

/** Where this month's reconciliation stands, and how last month closed. */
export function ReconcileCard({
  hasCashAccounts,
  hasUnreadableHolding = false,
  isLastUnavailable = false,
  isOutOfDate = false,
  lastClosed,
  lastMonth,
  outcome,
  status,
}: ReconcileCardProps) {
  // A bill not entered yet counts at its expected amount, as on /reconcile.
  const estimatedBills =
    outcome.result === undefined ? 0 : outcome.estimatedExpenseIds.length;
  const lastLine = isLastUnavailable
    ? COPY.lastUnavailable(formatReconciliationMonth(lastMonth))
    : lastClosed && lastResultLine(lastMonth, lastClosed);

  return (
    <DashboardCard
      detail={
        estimatedBills > 0
          ? RECONCILE_RESULTS_VIEW_COPY.estimatedBills(estimatedBills)
          : undefined
      }
      figure={currentFigure(outcome, hasCashAccounts, hasUnreadableHolding)}
      href="/reconcile"
      isOutOfDate={isOutOfDate}
      status={status}
      title={APP_SHELL_COPY.linkReconcile}
    >
      {lastLine !== undefined && (
        <p className="text-sm text-muted-foreground">{lastLine}</p>
      )}
    </DashboardCard>
  );
}
