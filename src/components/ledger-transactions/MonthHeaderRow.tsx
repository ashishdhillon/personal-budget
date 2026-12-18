"use client";

import { formatIsoMonthLong } from "@/lib/dates";

export interface MonthHeaderRowProps {
  /** How many columns the transaction table has; the row spans them all. */
  columnCount: number;
  /** The month, as `YYYY-MM`. */
  month: string;
}

/**
 * The header of a month in a ledger's transaction history, styled like a
 * cash cap change row: one header cell across every column, naming the month
 * whose rows follow.
 */
export function MonthHeaderRow({ columnCount, month }: MonthHeaderRowProps) {
  return (
    <tr className="border-b bg-muted/40">
      <th
        scope="rowgroup"
        colSpan={columnCount}
        className="px-4 py-2 text-left text-sm font-semibold text-foreground"
      >
        {formatIsoMonthLong(month)}
      </th>
    </tr>
  );
}
