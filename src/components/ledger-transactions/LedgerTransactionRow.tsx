"use client";

import { Pencil, Trash2 } from "lucide-react";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import {
  type LedgerTransactionGoalLink,
  LedgerTransactionGoalNote,
} from "@/components/ledger-transactions/LedgerTransactionGoalNote";
import { PINNED_ACTIONS_CELL } from "@/components/ledger-transactions/pinned-actions";
import type { TransactionWithBalance } from "@/components/ledger-transactions/running-balances";
import { Button } from "@/components/ui/button";
import { formatCalendarDay } from "@/lib/dates";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** A transaction as the history lists it. */
export interface LedgerTransactionRowData extends TransactionWithBalance {
  /** Half of a moved goal's funding transfer: read-only. */
  isGoalTransfer: boolean;
  goalLink?: LedgerTransactionGoalLink | undefined;
}

export interface LedgerTransactionRowProps {
  transaction: LedgerTransactionRowData;
  onDelete: (transaction: LedgerTransactionRowData) => void;
  onEdit?: ((transaction: LedgerTransactionRowData) => void) | undefined;
}

export function LedgerTransactionRow({
  transaction: tx,
  onDelete,
  onEdit,
}: LedgerTransactionRowProps) {
  return (
    <tr className="border-b last:border-b-0">
      <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
        {formatCalendarDay(tx.date)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm">
        {tx.type === BudgetLedgerTransactionType.Deposit
          ? LEDGER_TRANSACTION_LIST_COPY.typeDeposit
          : LEDGER_TRANSACTION_LIST_COPY.typeExpense}
      </td>
      <td className="w-full px-4 py-3 text-sm wrap-anywhere">
        {tx.description}
        {tx.notes !== undefined && (
          <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">
            {tx.notes}
          </p>
        )}
        <LedgerTransactionGoalNote
          isGoalTransfer={tx.isGoalTransfer}
          goalLink={tx.goalLink}
        />
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sm">
        {formatCurrency(
          tx.type === BudgetLedgerTransactionType.Expense
            ? -tx.amount
            : tx.amount,
        )}
      </td>
      <td
        className={cn(
          "whitespace-nowrap px-4 py-3 text-right font-mono text-sm",
          tx.runningBalance < 0 && "text-destructive",
        )}
      >
        {formatCurrency(tx.runningBalance)}
      </td>
      <td className={cn(PINNED_ACTIONS_CELL, "bg-card text-right")}>
        {!tx.isGoalTransfer && (
          <div className="flex items-center justify-end gap-1">
            {onEdit !== undefined && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${LEDGER_TRANSACTION_LIST_COPY.editButtonLabel}: ${tx.description}`}
                onClick={() => {
                  onEdit(tx);
                }}
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${LEDGER_TRANSACTION_LIST_COPY.deleteButtonLabel}: ${tx.description}`}
              onClick={() => {
                onDelete(tx);
              }}
            >
              <Trash2 aria-hidden="true" className="size-4 text-destructive" />
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}
