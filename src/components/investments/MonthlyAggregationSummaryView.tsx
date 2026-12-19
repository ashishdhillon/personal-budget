"use client";

import {
  LEDGER_INVESTMENT_TABLE_COPY,
  MONTHLY_AGGREGATION_SUMMARY_COPY,
} from "@/components/investments/copy";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import { cn } from "@/lib/utils";

export interface MonthlyAggregationSummaryViewProps {
  rows: LedgerMonthFigures[];
}

export function MonthlyAggregationSummaryView({
  rows,
}: MonthlyAggregationSummaryViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">
          {LEDGER_INVESTMENT_TABLE_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-muted-foreground">
            {MONTHLY_AGGREGATION_SUMMARY_COPY.noLedgerData}
          </p>
        ) : (
          // On a phone the card is narrower than the table, so it scrolls inside
          // its card instead of widening the page (#954).
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">
                    {LEDGER_INVESTMENT_TABLE_COPY.columnLedger}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    {LEDGER_INVESTMENT_TABLE_COPY.columnCash}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    {LEDGER_INVESTMENT_TABLE_COPY.columnInvested}
                  </th>
                  <th className="px-4 py-2 text-right font-medium">
                    {LEDGER_INVESTMENT_TABLE_COPY.columnNetBuySell}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.ledgerId} className="border-b last:border-b-0">
                    <td className="px-4 py-2 font-medium">{row.ledgerName}</td>
                    <td className="px-4 py-2 text-right font-mono">
                      {currencyFormatter.format(row.cashBalance)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono">
                      {currencyFormatter.format(row.investmentBalance)}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2 text-right font-mono",
                        row.monthlyInvestmentTarget >= 0 &&
                          "text-green-600 dark:text-green-400",
                      )}
                    >
                      {currencyFormatter.format(row.monthlyInvestmentTarget)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
