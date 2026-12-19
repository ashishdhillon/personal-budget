"use client";

import { useState } from "react";

import { CashCapChangeRow } from "@/components/ledger-transactions/CashCapChangeRow";
import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { DeleteTransactionDialog } from "@/components/ledger-transactions/DeleteTransactionDialog";
import {
  groupByMonthNewestFirst,
  withCashCapChanges,
} from "@/components/ledger-transactions/history-rows";
import {
  LedgerTransactionRow,
  type LedgerTransactionRowData,
} from "@/components/ledger-transactions/LedgerTransactionRow";
import { MonthHeaderRow } from "@/components/ledger-transactions/MonthHeaderRow";
import { PINNED_ACTIONS_CELL } from "@/components/ledger-transactions/pinned-actions";
import { computeRunningBalances } from "@/components/ledger-transactions/running-balances";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";
import type { CashCapChange } from "@/lib/ledgers/cash-cap";
import { isGoalTransfer } from "@/lib/ledgers/goal-purchase";
import type { ClosedGoalPurchaseDelete } from "@/lib/transaction-delete";
import { cn } from "@/lib/utils";

export interface LedgerTransactionListViewProps {
  /**
   * The names of the ledger's goals, open and closed, keyed by goal id. Leave it out
   * until the goals have loaded: a goal missing from it is taken as deleted.
   */
  goalNames?: Partial<Record<string, string>>;
  /**
   * The kind of each closed goal, keyed by goal id: deleting one's purchase
   * asks what becomes of the goal.
   */
  closedGoalKinds?: Partial<Record<string, SavingsGoalKind>>;
  /** The ledger's cash cap changes in day order, each shown as a row on its day. */
  cashCapChanges?: CashCapChange[];
  ledgerName: string;
  transactions: BudgetLedgerTransaction[];
  isLoading: boolean;
  onAddExpense: () => void;
  onAddDeposit?: () => void;
  onDeleteTransaction: (
    id: string,
    closedGoal?: ClosedGoalPurchaseDelete,
  ) => void;
  onEditTransaction?: (transaction: BudgetLedgerTransaction) => void;
}

/** Date, type, description, amount, balance and actions. */
const COLUMN_COUNT = 6;

/**
 * How many months of history show at first, and how many more each "Show
 * earlier months" adds (#870). Months with no rows don't count.
 */
export const LEDGER_HISTORY_MONTHS_PER_PAGE = 3;

export function LedgerTransactionListView({
  goalNames,
  closedGoalKinds,
  cashCapChanges = [],
  ledgerName,
  transactions,
  isLoading,
  onAddExpense,
  onAddDeposit,
  onDeleteTransaction,
  onEditTransaction,
}: LedgerTransactionListViewProps) {
  const rows: LedgerTransactionRowData[] = computeRunningBalances(
    transactions,
  ).map((tx) => ({
    ...tx,
    // Half of a moved goal's funding transfer: read-only, so the two halves
    // never come apart.
    isGoalTransfer: isGoalTransfer(tx),
    // A goal purchase whose goal was deleted keeps its mark, without a name.
    goalLink:
      tx.goalId === undefined || isGoalTransfer(tx)
        ? undefined
        : {
            goalId: tx.goalId,
            goalName: goalNames?.[tx.goalId],
            isGoalDeleted:
              goalNames !== undefined && goalNames[tx.goalId] === undefined,
          },
  }));
  const months = groupByMonthNewestFirst(
    withCashCapChanges(rows, cashCapChanges),
  );
  const [monthsShown, setMonthsShown] = useState(
    LEDGER_HISTORY_MONTHS_PER_PAGE,
  );
  // Kept once the dialog closes, so its text holds while it animates out.
  const [deleteTarget, setDeleteTarget] = useState<LedgerTransactionRowData>();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  function handleDeleteClick(row: LedgerTransactionRowData) {
    setDeleteTarget(row);
    setIsDeleteOpen(true);
  }

  function handleDeleteConfirm(closedGoal?: ClosedGoalPurchaseDelete) {
    if (deleteTarget !== undefined) {
      onDeleteTransaction(deleteTarget.id, closedGoal);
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
        // On a phone the card is narrower than the table. The actions column
        // stays pinned to the card's right edge, so edit and delete show
        // without scrolling (#850). The card is a size container, so that
        // column's styles follow the card's width, not the viewport's.
        <Card className="@container overflow-hidden">
          {/* relative keeps the sr-only header, which is absolutely positioned,
              inside the scroll area; otherwise it widens the page. */}
          <div className="relative overflow-x-auto">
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
                  {/* The row's half-muted tint, but opaque, so scrolled headings
                      don't show through. */}
                  <th
                    className={cn(
                      PINNED_ACTIONS_CELL,
                      "bg-[color-mix(in_srgb,var(--muted),var(--card))]",
                    )}
                  >
                    <span className="sr-only">
                      {LEDGER_TRANSACTION_LIST_COPY.columnActions}
                    </span>
                  </th>
                </tr>
              </thead>
              {/* Newest first, each month its own row group (#870). */}
              {months
                .slice(0, monthsShown)
                .map(({ month, rows: monthRows }) => (
                  <tbody key={month}>
                    <MonthHeaderRow columnCount={COLUMN_COUNT} month={month} />
                    {monthRows.map((row) =>
                      row.kind === "cashCapChange" ? (
                        <CashCapChangeRow
                          key={`cash-cap-${row.change.day}`}
                          change={row.change}
                          columnCount={COLUMN_COUNT}
                        />
                      ) : (
                        <LedgerTransactionRow
                          key={row.transaction.id}
                          transaction={row.transaction}
                          onDelete={handleDeleteClick}
                          onEdit={onEditTransaction}
                        />
                      ),
                    )}
                  </tbody>
                ))}
            </table>
          </div>
        </Card>
      )}

      {/* Cap changes alone never page: with no transactions the list shows
          its empty state. */}
      {!isLoading && transactions.length > 0 && months.length > monthsShown && (
        <Button
          className="self-center"
          variant="outline"
          onClick={() => {
            setMonthsShown(monthsShown + LEDGER_HISTORY_MONTHS_PER_PAGE);
          }}
        >
          {LEDGER_TRANSACTION_LIST_COPY.showEarlierMonthsButton}
        </Button>
      )}

      <DeleteTransactionDialog
        goalName={deleteTarget?.goalLink?.goalName}
        closedGoalKind={
          deleteTarget?.goalLink === undefined
            ? undefined
            : closedGoalKinds?.[deleteTarget.goalLink.goalId]
        }
        isGoalDeleted={deleteTarget?.goalLink?.isGoalDeleted ?? false}
        open={isDeleteOpen}
        onConfirm={handleDeleteConfirm}
        onOpenChange={setIsDeleteOpen}
      />
    </div>
  );
}
