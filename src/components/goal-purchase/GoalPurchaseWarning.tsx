"use client";

import { currencyFormatter } from "@/lib/formatters";

import { GOAL_PURCHASE_WARNING_COPY } from "./copy";

export interface GoalPurchaseWarningProps {
  /** Lets the amount input point at this message with aria-describedby. */
  id?: string;
  ledgerCashBalance: number;
}

/** Warns, under the amount, that a purchase takes more than the ledger's cash. */
export function GoalPurchaseWarning({
  id,
  ledgerCashBalance,
}: GoalPurchaseWarningProps) {
  return (
    <p
      id={id}
      role="status"
      className="text-xs text-amber-700 dark:text-amber-400"
    >
      {GOAL_PURCHASE_WARNING_COPY.message(
        currencyFormatter.format(ledgerCashBalance),
      )}
    </p>
  );
}
