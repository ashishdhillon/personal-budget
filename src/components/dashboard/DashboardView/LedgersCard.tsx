"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { OverspentLabel } from "@/components/ledgers/OverspentLabel";
import { currencyFormatter } from "@/lib/formatters";
import { totalLedgerBalance } from "@/lib/ledgers/ledger-totals";
import { isOverspent } from "@/lib/reconciliation/ledger-balance";
import type { Ledger } from "@/lib/types";

export interface LedgersCardProps {
  isOutOfDate?: boolean;
  ledgers: Ledger[];
  status: DashboardCardStatus;
}

/** The ledgers' total, and any ledger that is overspent. */
export function LedgersCard({
  isOutOfDate = false,
  ledgers,
  status,
}: LedgersCardProps) {
  const overspent = ledgers.filter((l) => isOverspent(l.cashBalance));
  const isEmpty = ledgers.length === 0;

  return (
    <DashboardCard
      className="sm:col-span-2 lg:col-span-3"
      detail={isEmpty ? COPY.noLedgers : COPY.ledgersActive(ledgers.length)}
      figure={
        isEmpty
          ? undefined
          : currencyFormatter.format(totalLedgerBalance(ledgers))
      }
      href="/ledgers"
      isOutOfDate={isOutOfDate}
      status={status}
      title={APP_SHELL_COPY.linkLedgers}
    >
      {overspent.length > 0 && (
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {overspent.map((ledger) => (
            <li key={ledger.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words">{ledger.name}</span>
              <span className="font-medium text-destructive tabular-nums">
                {currencyFormatter.format(ledger.cashBalance)}
              </span>
              <OverspentLabel />
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
