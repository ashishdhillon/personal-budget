"use client";

import { RECONCILE_RESULTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import { ReconcileTierTransfersView } from "@/components/reconcile/ReconcileTierTransfersView";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { currencyFormatter, formatSignedCurrency } from "@/lib/formatters";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";
import {
  buyFunding,
  transfersNeedSale,
} from "@/lib/reconciliation/trade-funding";
import { cn } from "@/lib/utils";

export interface ReconcileResultsViewProps {
  /** Bills counted at their expected amount because none was entered. */
  estimatedBillCount?: number;
  holdings: Pick<InvestmentAccount, "id" | "name">[];
  posture: Posture;
  result: ReconciliationResult;
}

export function ReconcileResultsView({
  estimatedBillCount = 0,
  holdings,
  posture,
  result,
}: ReconcileResultsViewProps) {
  const hasGap = result.cashGap > 0;
  // Older saved months can hold a fraction of a cent, which isn't a trade.
  const trade = toCents(result.recommendedInvestment);
  const isSell = trade < 0;
  const isBuy = trade > 0;
  const tradeAmount = Math.abs(trade);
  const tradeHint = isBuy
    ? COPY.buyHint[buyFunding(result)]
    : COPY.sellHint[
        transfersNeedSale(result) ? "beforeTransfers" : "inAnyOrder"
      ];
  // Signed and coloured: ahead of the investment target, or short of it.
  const margin = toCents(result.investmentMargin);
  const figures = [
    {
      label: isSell ? COPY.toSell : COPY.toInvest,
      value: currencyFormatter.format(tradeAmount),
    },
    {
      label: COPY.grossInvestmentTarget,
      value: currencyFormatter.format(result.grossInvestmentTarget),
    },
    {
      className:
        margin > 0
          ? "text-green-600 dark:text-green-400"
          : margin < 0
            ? "text-amber-700 dark:text-amber-400"
            : undefined,
      label: COPY.investmentMargin,
      value: formatSignedCurrency(margin),
    },
    {
      label: COPY.ledgerCash,
      value: currencyFormatter.format(result.ledgerCash),
    },
    {
      label: COPY.unallocatedCash,
      value: currencyFormatter.format(result.unallocatedCash),
    },
  ];
  const tiers = [
    {
      current: result.cashBalances.shortTerm,
      label: COPY.shortTerm,
      target: result.tierTargets.shortTerm,
    },
    {
      current: result.cashBalances.reserve,
      label: COPY.reserve,
      target: result.tierTargets.reserve,
    },
    {
      current: result.cashBalances.longTerm,
      label: COPY.longTerm,
      target: result.tierTargets.longTerm,
    },
  ];

  const allocations = result.holdingAllocations
    .filter((a) => a.allocatedAmount > 0)
    .map((a) => ({
      amount: a.allocatedAmount,
      id: a.accountId,
      name:
        holdings.find((h) => h.id === a.accountId)?.name ?? COPY.deletedHolding,
    }));

  return (
    <section className="space-y-6">
      <h2 className="text-lg font-semibold">{COPY.heading}</h2>
      {estimatedBillCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {COPY.estimatedBills(estimatedBillCount)}
        </p>
      )}

      <dl className="divide-y rounded-lg border text-sm">
        <div className="flex justify-between px-4 py-2">
          <dt className="text-muted-foreground">{COPY.posture}</dt>
          <dd>{COPY.postureLabels[posture]}</dd>
        </div>
        {figures.map((figure) => (
          <div key={figure.label} className="flex justify-between px-4 py-2">
            <dt className="text-muted-foreground">{figure.label}</dt>
            <dd className={cn("font-medium tabular-nums", figure.className)}>
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>

      {allocations.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">
            {COPY.allocationsHeading}
          </h3>
          <ul
            aria-label={COPY.allocationsHeading}
            className="space-y-1 text-sm"
          >
            {allocations.map((allocation) => (
              <li key={allocation.id} className="flex justify-between">
                <span>{allocation.name}</span>
                <span className="tabular-nums">
                  {currencyFormatter.format(allocation.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold">
          {COPY.tierTargetsHeading}
        </h3>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1 font-normal">{COPY.tier}</th>
              <th className="py-1 text-right font-normal">{COPY.current}</th>
              <th className="py-1 text-right font-normal">{COPY.target}</th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier) => (
              <tr key={tier.label} className="border-t">
                <td className="py-1">{tier.label}</td>
                <td className="py-1 text-right tabular-nums">
                  {currencyFormatter.format(tier.current)}
                </td>
                <td className="py-1 text-right tabular-nums">
                  {currencyFormatter.format(tier.target)}
                </td>
              </tr>
            ))}
            {hasGap && (
              <tr className="border-t font-medium text-destructive">
                <td className="py-1">{COPY.gap}</td>
                <td />
                <td className="py-1 text-right tabular-nums">
                  {currencyFormatter.format(-result.cashGap)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {(isBuy || isSell) && (
          <p className="mt-2 text-sm text-muted-foreground">
            {tradeHint(currencyFormatter.format(tradeAmount))}
          </p>
        )}
        {hasGap && (
          <p className="mt-2 text-sm text-muted-foreground">{COPY.gapHint}</p>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">{COPY.transfersHeading}</h3>
        <ReconcileTierTransfersView
          hasGap={hasGap}
          trade={isBuy ? "buy" : isSell ? "sell" : "none"}
          transfers={result.tierTransfers}
        />
      </div>
    </section>
  );
}
