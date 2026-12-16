"use client";

import { GOAL_CASH_CAP_WARNING_COPY } from "@/components/goals/copy";
import { InfoTooltip } from "@/components/info-tooltip";
import { currencyFormatter } from "@/lib/formatters";

export interface GoalCashCapWarningProps {
  /** The ledger's cash cap, which the goal's target is above. */
  cashCap: number;
}

/**
 * Warns that a goal's target is above its ledger's cash cap. Show it next to
 * the target when `isTargetAboveCashCap` holds.
 */
export function GoalCashCapWarning({ cashCap }: GoalCashCapWarningProps) {
  return (
    <InfoTooltip
      variant="warning"
      label={GOAL_CASH_CAP_WARNING_COPY.label(
        currencyFormatter.format(cashCap),
      )}
    />
  );
}
