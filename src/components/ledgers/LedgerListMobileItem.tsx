"use client";

import Link from "next/link";

import {
  LEDGER_LIST_MOBILE_ITEM_COPY,
  LEDGERS_PAGE_COPY,
} from "@/components/ledgers/copy";
import { OverspentLabel } from "@/components/ledgers/OverspentLabel";
import { Bar } from "@/components/ui/bar";
import { currencyFormatter } from "@/lib/formatters";
import { isOverspent } from "@/lib/reconciliation/ledger-balance";
import type { Ledger } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface LedgerListMobileItemProps {
  ledger: Ledger;
  /** The last row in the list, which has no divider below it. */
  isLast?: boolean;
}

/** One ledger in the list's mobile layout. */
export function LedgerListMobileItem({
  ledger,
  isLast = false,
}: LedgerListMobileItemProps) {
  const ledgerTotal = ledger.cashBalance + ledger.investmentBalance;
  const overspent = isOverspent(ledger.cashBalance);
  const capUsagePercent =
    ledger.cashCap != null && ledger.cashCap > 0
      ? (ledger.cashBalance / ledger.cashCap) * 100
      : 0;

  // The name link stretches over the whole item (its ::after fills the
  // relative <li>), so tapping anywhere opens the ledger.
  return (
    <li
      className={cn(
        "relative flex items-center justify-between px-4 py-3 hover:bg-muted/50",
        !isLast && "border-b",
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/ledgers/${ledger.id}`}
            className="font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {ledger.name}
          </Link>
          {overspent && <OverspentLabel />}
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {LEDGER_LIST_MOBILE_ITEM_COPY.cash(
            currencyFormatter.format(ledger.cashBalance),
          )}
          {ledger.investmentBalance > 0 &&
            LEDGER_LIST_MOBILE_ITEM_COPY.invested(
              currencyFormatter.format(ledger.investmentBalance),
            )}
        </span>
        {ledger.cashCap != null && (
          <Bar
            value={capUsagePercent}
            className="max-w-[120px]"
            aria-label={LEDGERS_PAGE_COPY.capUsageBarLabel(ledger.name)}
          />
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        <span
          className={cn(
            "font-mono text-sm font-medium",
            overspent && "text-destructive",
          )}
        >
          {currencyFormatter.format(ledgerTotal)}
        </span>
        {!!ledger.goalsCount && (
          <span className="text-xs text-muted-foreground">
            {LEDGER_LIST_MOBILE_ITEM_COPY.goals(ledger.goalsCount)}
          </span>
        )}
      </div>
    </li>
  );
}
