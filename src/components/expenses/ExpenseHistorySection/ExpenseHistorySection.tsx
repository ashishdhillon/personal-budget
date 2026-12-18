"use client";

import Link from "next/link";
import { useId } from "react";

import { EXPENSE_HISTORY_SECTION_COPY as COPY } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection.copy";
import { InfoTooltip } from "@/components/info-tooltip";
import { reconcileHref } from "@/components/reconcile/reconcile-href";
import { formatIsoMonthLong } from "@/lib/dates";
import { currencyFormatter } from "@/lib/formatters";
import type { ExpenseHistory } from "@/lib/reconciliation/expense-history";

export interface ExpenseHistorySectionProps {
  hasError?: boolean;
  /** Undefined until it loads. */
  history: ExpenseHistory | undefined;
  /** The expense is charged to a card, so it has no amounts of its own. */
  isChargedToCard?: boolean;
}

const MESSAGE = "text-sm text-muted-foreground";

/** What a recurring expense cost each month, from past reconciliations. */
export function ExpenseHistorySection({
  hasError = false,
  history,
  isChargedToCard = false,
}: ExpenseHistorySectionProps) {
  const headingId = useId();
  const months = history?.months ?? [];
  const hasAmounts = months.some(({ amount }) => amount !== undefined);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-lg font-semibold">
        {COPY.title}
      </h2>

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.loadError}
        </p>
      )}

      {!history && !hasError && <p className={MESSAGE}>{COPY.loading}</p>}

      {history && !hasAmounts && (
        <p className={MESSAGE}>
          {isChargedToCard ? COPY.chargedToCard : COPY.empty}
        </p>
      )}

      {hasAmounts && (
        <div className="divide-y rounded-lg border text-sm">
          <ul aria-labelledby={headingId} className="divide-y">
            {months.map(({ amount, estimated, month, recordedName }) => (
              <li
                key={month}
                className="relative flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50"
              >
                {/* The link stretches over the whole row. The hints sit above it,
                    padded so that a near miss doesn't open the month. */}
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Link
                    href={reconcileHref(month)}
                    className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                  >
                    {formatIsoMonthLong(month)}
                  </Link>
                  {recordedName !== undefined && (
                    <InfoTooltip
                      className="relative z-10 -my-2 -ml-1 p-2 text-muted-foreground"
                      label={COPY.recordedAs(recordedName)}
                    />
                  )}
                </span>
                {estimated && (
                  <InfoTooltip
                    className="relative z-10 -mx-1.5 -my-2 px-1.5 py-2 text-xs text-muted-foreground"
                    label={COPY.estimatedHint}
                  >
                    {COPY.estimatedMarker}
                  </InfoTooltip>
                )}
                {amount === undefined ? (
                  <span className="text-muted-foreground">
                    <span aria-hidden="true">{COPY.noAmount}</span>
                    <span className="sr-only">{COPY.noAmountLabel}</span>
                  </span>
                ) : (
                  <span className="tabular-nums">
                    {currencyFormatter.format(amount)}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {history?.average !== undefined && (
            <p className="flex justify-between gap-3 px-4 py-2.5 font-medium">
              <span>
                {months.some(({ estimated }) => estimated)
                  ? COPY.averageWithoutEstimates
                  : COPY.average}
              </span>
              <span className="tabular-nums">
                {currencyFormatter.format(history.average)}
              </span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
