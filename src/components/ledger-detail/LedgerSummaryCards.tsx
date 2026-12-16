"use client";

import { TriangleAlert } from "lucide-react";

import { InfoTooltip } from "@/components/info-tooltip";
import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type CalendarDay,
  calendarDayMonth,
  todayCalendarDay,
} from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { currencyFormatter, signedCurrencyFormatter } from "@/lib/formatters";
import { overspentAmount } from "@/lib/reconciliation/ledger-balance";
import { calculateLedgerPeriodChange } from "@/lib/reconciliation/ledger-period-change";
import type { Ledger } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface LedgerSummaryCardsProps {
  ledger: Ledger | undefined;
  transactions: BudgetLedgerTransaction[];
  /** The ledger or its transactions are still loading. */
  isLoading?: boolean;
  /** Break the balance down into cash and investments. */
  showSplit?: boolean;
}

export function LedgerSummaryCards({
  ledger,
  transactions,
  isLoading = false,
  showSplit = false,
}: LedgerSummaryCardsProps) {
  const cashBalance = ledger?.cashBalance ?? 0;
  const investmentBalance = ledger?.investmentBalance ?? 0;
  const totalBalance = cashBalance + investmentBalance;
  const overspent = overspentAmount(cashBalance);
  const cashPercent =
    totalBalance > 0 ? Math.round((cashBalance / totalBalance) * 100) : 0;
  const investedPercent = totalBalance > 0 ? 100 - cashPercent : 0;

  const thisMonth = calendarDayMonth(todayCalendarDay());
  const isThisMonth = (date: CalendarDay) =>
    calendarDayMonth(date) === thisMonth;
  const thisMonthTx = transactions.filter((tx) => isThisMonth(tx.date));
  const { cashChange, investmentChange } = calculateLedgerPeriodChange({
    cashCap: ledger?.cashCap,
    inPeriod: isThisMonth,
    transactions,
  });
  const monthlyDeposits = thisMonthTx
    .filter((tx) => tx.type === BudgetLedgerTransactionType.Deposit)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const monthlyExpenses = thisMonthTx
    .filter((tx) => tx.type === BudgetLedgerTransactionType.Expense)
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Until the ledger is known it may have a split, so one placeholder stands in
  // for the whole row instead of guessing the number of cards.
  return isLoading ? (
    <Skeleton className="h-36 w-full rounded-xl" />
  ) : (
    // With a split, tablets put the total on its own row: three cards across
    // are too narrow for large balances until lg.
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:grid-cols-2",
        showSplit && "lg:grid-cols-3",
      )}
    >
      <Card className={cn("p-4", showSplit && "md:col-span-2 lg:col-span-1")}>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {LEDGER_DETAIL_COPY.totalSectionTitle}
        </p>
        <p
          className={cn(
            "mt-2 font-mono text-3xl font-semibold",
            overspent > 0 && "text-destructive",
          )}
        >
          {currencyFormatter.format(totalBalance)}
        </p>
        {overspent > 0 && (
          <p
            className="mt-2 flex items-start gap-1.5 text-sm text-destructive"
            data-testid="overspent-notice"
          >
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {LEDGER_DETAIL_COPY.overspentNotice(
              currencyFormatter.format(overspent),
            )}
          </p>
        )}
        {showSplit && (
          <p className="mt-1 text-sm text-muted-foreground">
            {LEDGER_DETAIL_COPY.totalSubLabel(
              currencyFormatter.format(cashBalance),
              currencyFormatter.format(investmentBalance),
            )}
          </p>
        )}
      </Card>

      {showSplit && (
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {LEDGER_DETAIL_COPY.splitSectionTitle}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">
                {LEDGER_DETAIL_COPY.splitCashLabel}
              </p>
              <p className="font-mono text-lg font-semibold">{cashPercent}%</p>
              <p className="font-mono text-sm text-muted-foreground">
                {currencyFormatter.format(cashBalance)}{" "}
                <span data-testid="cash-month-change">
                  <InfoTooltip label={LEDGER_DETAIL_COPY.monthChangeHint}>
                    {LEDGER_DETAIL_COPY.monthChange(
                      signedCurrencyFormatter.format(cashChange),
                    )}
                  </InfoTooltip>
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {LEDGER_DETAIL_COPY.splitInvestmentLabel}
              </p>
              <p className="font-mono text-lg font-semibold">
                {investedPercent}%
              </p>
              <p className="font-mono text-sm text-muted-foreground">
                {currencyFormatter.format(investmentBalance)}{" "}
                <span data-testid="invested-month-change">
                  <InfoTooltip label={LEDGER_DETAIL_COPY.monthChangeHint}>
                    {LEDGER_DETAIL_COPY.monthChange(
                      signedCurrencyFormatter.format(investmentChange),
                    )}
                  </InfoTooltip>
                </span>
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {LEDGER_DETAIL_COPY.monthSectionTitle}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span>{LEDGER_DETAIL_COPY.monthDepositsLabel}</span>
            <span className="font-mono">
              {currencyFormatter.format(monthlyDeposits)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span>{LEDGER_DETAIL_COPY.monthExpensesLabel}</span>
            <span className="font-mono">
              {currencyFormatter.format(monthlyExpenses)}
            </span>
          </div>
          <div className="flex justify-between border-t pt-2 text-sm font-medium">
            <span>{LEDGER_DETAIL_COPY.monthNetLabel}</span>
            <span className="font-mono">
              {currencyFormatter.format(monthlyDeposits - monthlyExpenses)}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
