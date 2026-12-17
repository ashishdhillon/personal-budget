"use client";

import Link from "next/link";
import { useRef } from "react";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LedgerNextSteps } from "@/components/ledger-detail/LedgerNextSteps";
import { LedgerSummaryCards } from "@/components/ledger-detail/LedgerSummaryCards";
import type { LoadState } from "@/components/ledger-detail/load-state";
import { LedgerTransactionListView } from "@/components/ledger-transactions";
import { EditLedgerDialog } from "@/components/ledgers";
import { SavingsGoalListView } from "@/components/savings-goals";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  type FundedSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { cashCapChanges } from "@/lib/ledgers/cash-cap";
import { hasInvestmentSplit } from "@/lib/ledgers/investment-split";
import type { ClosedGoalPurchaseDelete } from "@/lib/transaction-delete";
import type { Ledger, UpdateLedgerInput } from "@/lib/types";

export interface LedgerDetailViewProps {
  ledger: Ledger | undefined;
  transactions: BudgetLedgerTransaction[];
  /** Every goal of the ledger: the open ones are listed, and closed ones still name their purchases. */
  savingsGoals: FundedSavingsGoal[];
  ledgerState: LoadState;
  transactionsState: LoadState;
  goalsState: LoadState;
  onSaveLedger: (id: string, data: UpdateLedgerInput) => Promise<void>;
  onAddExpense: () => void;
  onAddDeposit: () => void;
  onAddGoal: () => void;
  onDeleteTransaction: (
    id: string,
    closedGoal?: ClosedGoalPurchaseDelete,
  ) => void;
  onEditTransaction: (tx: BudgetLedgerTransaction) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (
    id: string,
    data: { name: string; targetAmount: number },
  ) => Promise<void>;
  onReorderGoal: (goalId: string, swapWithId: string) => Promise<void>;
}

export function LedgerDetailView({
  ledger,
  transactions,
  savingsGoals,
  ledgerState,
  transactionsState,
  goalsState,
  onSaveLedger,
  onAddExpense,
  onAddDeposit,
  onAddGoal,
  onDeleteTransaction,
  onEditTransaction,
  onDeleteGoal,
  onEditGoal,
  onReorderGoal,
}: LedgerDetailViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A dialog returns focus to whatever had it when it opened. Saving a next step
  // removes the next steps, so start from the heading, which stays.
  const focusHeading = () => {
    headingRef.current?.focus({ preventScroll: true });
  };

  const openGoals = savingsGoals.filter(isGoalOpen);
  const showSplit = ledger !== undefined && hasInvestmentSplit(ledger);
  const states = [ledgerState, transactionsState, goalsState];
  const hasError = states.includes("error");
  const isEmpty = transactions.length === 0 && openGoals.length === 0;
  // A ledger with a split keeps its usual layout even when it is empty.
  const showNextSteps =
    ledger !== undefined &&
    isEmpty &&
    !showSplit &&
    states.every((state) => state === "ready");
  // The reads finish in any order. Until the last one does, a list that loaded
  // empty may still give way to the next steps, so don't call it empty yet.
  const mayShowNextSteps =
    isEmpty && !showSplit && !hasError && states.includes("loading");
  // After a failed load an empty list may just be missing, so leave it out
  // rather than say there is nothing in it.
  const showTransactions =
    transactionsState !== "error" || transactions.length > 0;
  const showGoals = goalsState !== "error" || openGoals.length > 0;

  const capPart =
    ledger?.cashCap !== undefined
      ? LEDGER_DETAIL_COPY.headerCashCap(
          currencyFormatter.format(ledger.cashCap),
        )
      : LEDGER_DETAIL_COPY.headerNoCashCap;
  const goalsPart = LEDGER_DETAIL_COPY.headerGoals(openGoals.length);
  const summaryLine = showSplit
    ? LEDGER_DETAIL_COPY.headerSummary(capPart, goalsPart)
    : goalsPart;
  const isSummaryLoading =
    ledgerState === "loading" || goalsState === "loading";

  return (
    <div className="flex flex-col gap-6 px-4 py-8">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/ledgers" className="hover:underline">
          {LEDGER_DETAIL_COPY.breadcrumbParent}
        </Link>
        {" / "}
        <span className="wrap-anywhere">{ledger?.name ?? ""}</span>
      </nav>

      {/* Header: at phone width the actions wrap below the title. */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight wrap-anywhere outline-none"
          >
            {ledger?.name ?? ""}
          </h1>
          {isSummaryLoading ? (
            <Skeleton className="mt-1 h-5 w-40" />
          ) : (
            ledgerState === "ready" &&
            showGoals && (
              <p className="mt-1 text-sm text-muted-foreground">
                {summaryLine}
              </p>
            )
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ledger !== undefined && (
            <EditLedgerDialog
              ledgerId={ledger.id}
              initialName={ledger.name}
              initialCashCap={ledger.cashCap}
              onSave={onSaveLedger}
            />
          )}
          {/* The next steps offer these same actions. */}
          {!showNextSteps && (
            <>
              <Button variant="outline" onClick={onAddExpense}>
                {LEDGER_DETAIL_COPY.addExpenseButton}
              </Button>
              <Button onClick={onAddDeposit}>
                {LEDGER_DETAIL_COPY.addDepositButton}
              </Button>
            </>
          )}
        </div>
      </div>

      {ledgerState !== "error" && showTransactions && (
        <LedgerSummaryCards
          ledger={ledger}
          transactions={transactions}
          isLoading={
            ledgerState === "loading" || transactionsState === "loading"
          }
          showSplit={showSplit}
        />
      )}

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {LEDGER_DETAIL_COPY.loadError}
        </p>
      )}

      {showNextSteps ? (
        <LedgerNextSteps
          onAddDeposit={() => {
            focusHeading();
            onAddDeposit();
          }}
          onAddExpense={() => {
            focusHeading();
            onAddExpense();
          }}
          onAddGoal={() => {
            focusHeading();
            onAddGoal();
          }}
        />
      ) : (
        // Tablets stack the columns so both tables get the full width. From lg,
        // minmax(0, 1fr) lets the transaction column shrink below the table's
        // width, so the table scrolls inside its card instead of widening the page.
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {showTransactions && (
            <LedgerTransactionListView
              goalNames={
                goalsState === "ready"
                  ? Object.fromEntries(
                      savingsGoals.map((goal) => [goal.id, goal.name]),
                    )
                  : undefined
              }
              closedGoalKinds={Object.fromEntries(
                savingsGoals
                  .filter((goal) => !isGoalOpen(goal))
                  .map((goal) => [goal.id, goal.kind]),
              )}
              cashCapChanges={
                ledger === undefined ? undefined : cashCapChanges(ledger)
              }
              ledgerName={ledger?.name ?? ""}
              transactions={transactions}
              isLoading={transactionsState === "loading" || mayShowNextSteps}
              onAddExpense={onAddExpense}
              onAddDeposit={onAddDeposit}
              onDeleteTransaction={onDeleteTransaction}
              onEditTransaction={onEditTransaction}
            />
          )}

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight">
                {LEDGER_DETAIL_COPY.goalsSectionTitle}
              </h2>
              <Button variant="outline" size="sm" onClick={onAddGoal}>
                {LEDGER_DETAIL_COPY.addGoalButton}
              </Button>
            </div>
            {goalsState === "loading" || mayShowNextSteps ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              showGoals && (
                <SavingsGoalListView
                  cashCap={ledger?.cashCap}
                  goals={openGoals}
                  onDelete={onDeleteGoal}
                  onEdit={onEditGoal}
                  onReorder={onReorderGoal}
                />
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
