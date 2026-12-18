"use client";

import { GOAL_PURCHASE_SUMMARY_COPY as COPY } from "@/components/goal-purchase/copy";
import {
  GoalPurchaseRow,
  type PurchaseEntry,
} from "@/components/goal-purchase/GoalPurchaseRow";
import { InfoTooltip } from "@/components/info-tooltip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import type { GoalProgress } from "@/lib/goal-progress";
import { cn } from "@/lib/utils";

export interface GoalPurchaseSummaryProps {
  /** The ledger's cash, to flag a still-funded amount that exceeds it. */
  ledgerCashBalance: number;
  progress: GoalProgress;
  /** Each linked expense's summary and notes, keyed by transaction id. */
  purchaseEntries: Partial<Record<string, PurchaseEntry>>;
  purchases: SavingsGoalPurchase[];
  onDeletePurchase?: (
    purchase: SavingsGoalPurchase,
    entry: PurchaseEntry,
  ) => void;
  onEditPurchase?: (
    purchase: SavingsGoalPurchase,
    entry: PurchaseEntry,
  ) => void;
}

interface SummaryFigure {
  label: string;
  /** Show the amount itself in the warning colour. */
  tone?: "warning";
  value: number;
  /** A note on the amount, shown on hover. */
  warning?: string;
}

/** What has been spent on a goal, what is currently funded and what is left of its target. */
export function GoalPurchaseSummary({
  ledgerCashBalance,
  progress,
  purchaseEntries,
  purchases,
  onDeletePurchase,
  onEditPurchase,
}: GoalPurchaseSummaryProps) {
  // An overspent ledger has no cash to spend, not a negative amount of it.
  const availableCash = Math.max(0, ledgerCashBalance);
  const figures: SummaryFigure[] = [
    { label: COPY.spentLabel, value: progress.spentAmount },
    // A goal spent ahead of its funding has nothing funded to spend; show by
    // how much it is ahead.
    progress.owedAmount > 0
      ? { label: COPY.owedLabel, value: progress.owedAmount }
      : {
          label: COPY.fundedLabel,
          value: progress.fundedAvailable,
          // Spending all of it now would draw on investments or overspend.
          warning:
            progress.fundedAvailable > availableCash
              ? COPY.fundedBeyondCash(currencyFormatter.format(availableCash))
              : undefined,
        },
    // Past the target, show by how much rather than a negative remainder.
    progress.overTargetAmount > 0
      ? {
          label: COPY.overTargetLabel,
          tone: "warning",
          value: progress.overTargetAmount,
        }
      : { label: COPY.remainingTargetLabel, value: progress.remainingTarget },
  ];
  const rows = purchases.map((purchase) => ({
    ...purchase,
    entry:
      purchase.transactionId === undefined
        ? undefined
        : purchaseEntries[purchase.transactionId],
  }));

  return (
    <Card>
      <CardContent className="pt-6">
        <dl className="grid grid-cols-3 gap-4">
          {figures.map((figure) => (
            <div key={figure.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{figure.label}</dt>
              <dd
                className={cn(
                  "font-mono text-lg font-semibold tabular-nums",
                  figure.tone === "warning" &&
                    "text-amber-700 dark:text-amber-400",
                )}
              >
                {figure.warning === undefined ? (
                  currencyFormatter.format(figure.value)
                ) : (
                  <InfoTooltip
                    className="text-amber-700 dark:text-amber-400"
                    label={figure.warning}
                  >
                    {currencyFormatter.format(figure.value)}
                  </InfoTooltip>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">
          {COPY.purchasesTitle}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-4 pb-3 text-sm text-muted-foreground">
            {COPY.emptyPurchases}
          </p>
        ) : (
          <ul>
            {rows.map((purchase) => (
              <GoalPurchaseRow
                key={purchase.id}
                entry={purchase.entry}
                purchase={purchase}
                onDelete={onDeletePurchase}
                onEdit={onEditPurchase}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
