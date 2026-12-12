"use client";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currencyFormatter } from "@/lib/formatters";
import type { HoldingSplitRow } from "@/lib/reconciliation/investments-summary";

import { HOLDING_SPLIT_COPY } from "./copy";

export interface HoldingSplitViewProps {
  /** Undefined until actual investment-account balances are known. */
  rows: HoldingSplitRow[] | undefined;
}

export function HoldingSplitView({ rows }: HoldingSplitViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">
          {HOLDING_SPLIT_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows === undefined ? (
          <p className="px-4 pb-4 text-sm">
            <Link href="/reconcile" className="text-primary hover:underline">
              {HOLDING_SPLIT_COPY.needsBalances}
            </Link>
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-muted-foreground">
            {HOLDING_SPLIT_COPY.noBuyThisMonth}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">
                  {HOLDING_SPLIT_COPY.columnAccount}
                </th>
                <th className="px-4 py-2 text-right font-medium">
                  {HOLDING_SPLIT_COPY.columnAmount}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.accountId} className="border-b last:border-b-0">
                  <td className="px-4 py-2 font-medium">{row.accountName}</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {currencyFormatter.format(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
