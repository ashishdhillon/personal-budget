"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { allocationShareText } from "@/components/investments/allocation-share-text";
import {
  MISSING_INPUTS_CARD_COPY,
  TARGET_ALLOCATION_COPY,
} from "@/components/investments/copy";
import { tradeHeadline } from "@/components/investments/trade-headline";
import { computeCurrentAllocation } from "@/lib/reconciliation/current-allocation";
import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";
import { formatReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface InvestmentsCardProps {
  data: Pick<
    InvestmentsSummaryData,
    "accounts" | "holdingSnapshot" | "ledgerFigures" | "summary"
  >;
  isOutOfDate?: boolean;
  status: DashboardCardStatus;
}

/** The month's recommended trade, and each holding against its target. */
export function InvestmentsCard({
  data: { accounts, holdingSnapshot, ledgerFigures, summary },
  isOutOfDate = false,
  status,
}: InvestmentsCardProps) {
  const { recommendation } = summary;
  // Without ledgers there is nothing to recommend, as on the page itself.
  const hasLedgers = ledgerFigures.length > 0;
  const allocation = computeCurrentAllocation(accounts, holdingSnapshot);
  // Shares that cover only some holdings can't be set against their targets,
  // so the card shows just the targets and leaves the rest to the page.
  const current = allocation?.complete === true ? allocation : undefined;
  const month = current && formatReconciliationMonth(current.month);

  return (
    <DashboardCard
      detail={hasLedgers ? undefined : COPY.noLedgers}
      figure={
        !hasLedgers
          ? undefined
          : "missing" in recommendation
            ? MISSING_INPUTS_CARD_COPY[recommendation.missing].title
            : tradeHeadline(recommendation.recommendedAmount)
      }
      href="/investments"
      isOutOfDate={isOutOfDate}
      status={status}
      title={APP_SHELL_COPY.linkInvestments}
    >
      {accounts.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap justify-between gap-x-2"
            >
              <span className="min-w-0 break-words">{account.name}</span>
              <span className="ml-auto text-right text-muted-foreground tabular-nums">
                {allocationShareText({
                  compareWithTarget: current !== undefined,
                  month,
                  share: current?.shares[account.id],
                }) ?? TARGET_ALLOCATION_COPY.targetLabel(account.targetPercent)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {month !== undefined && (
        <p className="text-xs text-muted-foreground">
          {COPY.sharesFrom(month)}
        </p>
      )}
    </DashboardCard>
  );
}
