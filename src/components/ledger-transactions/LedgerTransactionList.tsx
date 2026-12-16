"use client";

import { Pencil, Target, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { DeleteTransactionDialog } from "@/components/ledger-transactions/DeleteTransactionDialog";
import { computeRunningBalances } from "@/components/ledger-transactions/running-balances";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface LedgerTransactionListViewProps {
  /**
   * The names of the ledger's goals, open and closed, keyed by goal id. Leave it out
   * until the goals have loaded: a goal missing from it is taken as deleted.
   */
  goalNames?: Partial<Record<string, string>>;
  ledgerName: string;
  transactions: BudgetLedgerTransaction[];
  isLoading: boolean;
  onAddExpense: () => void;
  onAddDeposit?: () => void;
  onDeleteTransaction: (id: string) => void;
  onEditTransaction?: (transaction: BudgetLedgerTransaction) => void;
}

export function LedgerTransactionListView({
  goalNames,
  ledgerName,
  transactions,
  isLoading,
  onAddExpense,
  onAddDeposit,
  onDeleteTransaction,
  onEditTransaction,
}: LedgerTransactionListViewProps) {
  const rows = computeRunningBalances(transactions).map((tx) => ({
    ...tx,
    // A goal purchase whose goal was deleted keeps its mark, without a name.
    goalLink:
      tx.goalId === undefined
        ? undefined
        : {
            goalId: tx.goalId,
            goalName: goalNames?.[tx.goalId],
            isGoalDeleted:
              goalNames !== undefined && goalNames[tx.goalId] === undefined,
          },
  }));
  // Kept once the dialog closes, so its text holds while it animates out.
  const [deleteTarget, setDeleteTarget] = useState<(typeof rows)[number]>();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  function handleDeleteClick(row: (typeof rows)[number]) {
    setDeleteTarget(row);
    setIsDeleteOpen(true);
  }

  function handleDeleteConfirm() {
    if (deleteTarget !== undefined) {
      onDeleteTransaction(deleteTarget.id);
    }
    setIsDeleteOpen(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
            {ledgerName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {LEDGER_TRANSACTION_LIST_COPY.title}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAddDeposit !== undefined && (
            <Button variant="outline" onClick={onAddDeposit}>
              {LEDGER_TRANSACTION_LIST_COPY.addDepositButton}
            </Button>
          )}
          <Button onClick={onAddExpense}>
            {LEDGER_TRANSACTION_LIST_COPY.addExpenseButton}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </Card>
      ) : transactions.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          {LEDGER_TRANSACTION_LIST_COPY.emptyStateMessage}
        </p>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">
                    {LEDGER_TRANSACTION_LIST_COPY.columnDate}
                  </th>
                  <th className="px-4 py-3">
                    {LEDGER_TRANSACTION_LIST_COPY.columnType}
                  </th>
                  <th className="px-4 py-3">
                    {LEDGER_TRANSACTION_LIST_COPY.columnDescription}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    {LEDGER_TRANSACTION_LIST_COPY.columnAmount}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    {LEDGER_TRANSACTION_LIST_COPY.columnBalance}
                  </th>
                  <th className="px-4 py-3">
                    <span className="sr-only">
                      {LEDGER_TRANSACTION_LIST_COPY.columnActions}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((tx) => (
                  <tr key={tx.id} className="border-b last:border-b-0">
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
                      {tx.goalLink !== undefined &&
                        (tx.goalLink.goalName !== undefined ? (
                          <Link
                            href={`/goals/${tx.goalLink.goalId}/purchase`}
                            className="mt-0.5 flex w-fit items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:underline"
                          >
                            <Target aria-hidden="true" className="size-3" />
                            {LEDGER_TRANSACTION_LIST_COPY.goalLinkLabel(
                              tx.goalLink.goalName,
                            )}
                          </Link>
                        ) : (
                          <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <Target aria-hidden="true" className="size-3" />
                            {tx.goalLink.isGoalDeleted
                              ? LEDGER_TRANSACTION_LIST_COPY.deletedGoalLabel
                              : LEDGER_TRANSACTION_LIST_COPY.goalPurchaseLabel}
                          </span>
                        ))}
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
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {onEditTransaction !== undefined && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`${LEDGER_TRANSACTION_LIST_COPY.editButtonLabel}: ${tx.description}`}
                            onClick={() => {
                              onEditTransaction(tx);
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
                            handleDeleteClick(tx);
                          }}
                        >
                          <Trash2
                            aria-hidden="true"
                            className="size-4 text-destructive"
                          />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <DeleteTransactionDialog
        goalName={deleteTarget?.goalLink?.goalName}
        isGoalDeleted={deleteTarget?.goalLink?.isGoalDeleted ?? false}
        open={isDeleteOpen}
        onConfirm={handleDeleteConfirm}
        onOpenChange={setIsDeleteOpen}
      />
    </div>
  );
}
