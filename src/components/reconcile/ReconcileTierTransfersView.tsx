"use client";

import { RECONCILE_TIER_TRANSFERS_VIEW_COPY } from "@/components/reconcile/ReconcileTierTransfersView.copy";
import { currencyFormatter } from "@/lib/formatters";
import type { TierTransfer } from "@/lib/reconciliation/tier-transfers";

export interface ReconcileTierTransfersViewProps {
  /** There isn't enough cash to reach every target. */
  hasGap?: boolean;
  /** The recommended trade, which Long-term cash settles. */
  trade?: "buy" | "none" | "sell";
  transfers: TierTransfer[];
}

export function ReconcileTierTransfersView({
  hasGap = false,
  trade = "none",
  transfers,
}: ReconcileTierTransfersViewProps) {
  return transfers.length === 0 ? (
    <p className="text-sm text-muted-foreground">
      {hasGap
        ? RECONCILE_TIER_TRANSFERS_VIEW_COPY.nothingToMove[trade]
        : RECONCILE_TIER_TRANSFERS_VIEW_COPY.emptyState[trade]}
    </p>
  ) : (
    <ul className="space-y-2">
      {transfers.map((transfer, index) => {
        const fromLabel =
          RECONCILE_TIER_TRANSFERS_VIEW_COPY.tierLabel[transfer.from];
        const toLabel =
          RECONCILE_TIER_TRANSFERS_VIEW_COPY.tierLabel[transfer.to];
        return (
          <li
            key={index}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span>
              {fromLabel} {RECONCILE_TIER_TRANSFERS_VIEW_COPY.transferArrow}{" "}
              {toLabel}
            </span>
            <span className="font-medium tabular-nums">
              {currencyFormatter.format(transfer.amount)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
