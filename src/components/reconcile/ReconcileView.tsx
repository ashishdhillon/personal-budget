"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import { shiftReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";

import { ReconcileBalanceInputsView } from "./ReconcileBalanceInputsView";
import { ReconcileCardInputsView } from "./ReconcileCardInputsView";
import { ReconcileInvestmentInputsView } from "./ReconcileInvestmentInputsView";
import { ReconcileMissingInputsView } from "./ReconcileMissingInputsView";
import { ReconcileResultsView } from "./ReconcileResultsView";
import {
  ReconcileSaveBarView,
  type ReconcileSaveBarViewProps,
} from "./ReconcileSaveBarView";
import { RECONCILE_VIEW_COPY } from "./ReconcileView.copy";

export interface ReconcileViewProps {
  accountBalances: Record<string, number | undefined>;
  accounts: ReconciliationAccount[];
  alreadyInvested: number | undefined;
  cardBalances: Record<string, CardBalances | undefined>;
  cards: CreditCard[];
  expenseAmounts: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  /** Loading any of the data failed. */
  hasError?: boolean;
  holdingBalances: Record<string, number | undefined>;
  holdings: InvestmentAccount[];
  /** Accounts, cards, expenses, ledgers, posture or the saved month are still loading. */
  isLoading?: boolean;
  /** `YYYY-MM` */
  month: string;
  onAccountBalanceChange: (
    accountId: string,
    balance: number | undefined,
  ) => void;
  onAlreadyInvestedChange: (amount: number | undefined) => void;
  onCardBalancesChange: (cardId: string, balances: CardBalances) => void;
  onExpenseAmountChange: (
    expenseId: string,
    amount: number | undefined,
  ) => void;
  onHoldingBalanceChange: (
    holdingId: string,
    balance: number | undefined,
  ) => void;
  onMonthChange: (month: string) => void;
  onNewExpense?: () => void;
  outcome: ReconciliationOutcome;
  posture: Posture;
  /**
   * The result shown is the one saved for the month, and today's setup
   * would give a different one.
   */
  resultChangedSinceSave?: boolean;
  /** Save state of the month's entries. */
  saveBar: ReconcileSaveBarViewProps;
}

export function ReconcileView({
  accountBalances,
  accounts,
  alreadyInvested,
  cardBalances,
  cards,
  expenseAmounts,
  expenses,
  hasError = false,
  holdingBalances,
  holdings,
  isLoading = false,
  month,
  onAccountBalanceChange,
  onAlreadyInvestedChange,
  onCardBalancesChange,
  onExpenseAmountChange,
  onHoldingBalanceChange,
  onMonthChange,
  onNewExpense,
  outcome,
  posture,
  resultChangedSinceSave = false,
  saveBar,
}: ReconcileViewProps) {
  const instanceId = useId();
  const monthLabelId = `${instanceId}-month`;
  const cashAccounts = accounts.filter((a) => CASH_TIERS.has(a.tier));
  // Investment-tier accounts are retired in favour of holdings (#663).
  const hasInvestmentTierAccounts = cashAccounts.length < accounts.length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {RECONCILE_VIEW_COPY.pageHeading}
          </h1>
          <p className="text-sm text-muted-foreground">
            {RECONCILE_VIEW_COPY.tagline}
          </p>
        </div>
        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <p id={monthLabelId} className="text-sm font-medium">
              {RECONCILE_VIEW_COPY.monthLabel}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={RECONCILE_VIEW_COPY.previousMonth}
                disabled={saveBar.isSaving === true}
                onClick={() => {
                  onMonthChange(shiftReconciliationMonth(month, -1));
                }}
              >
                <ChevronLeft />
              </Button>
              <output
                aria-labelledby={monthLabelId}
                className="w-20 text-center text-sm tabular-nums"
              >
                {month}
              </output>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={RECONCILE_VIEW_COPY.nextMonth}
                disabled={saveBar.isSaving === true}
                onClick={() => {
                  onMonthChange(shiftReconciliationMonth(month, 1));
                }}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          {onNewExpense !== undefined && (
            <Button type="button" variant="outline" onClick={onNewExpense}>
              {RECONCILE_VIEW_COPY.actionNewExpense}
            </Button>
          )}
        </div>
      </div>

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {RECONCILE_VIEW_COPY.loadError}
        </p>
      )}

      {isLoading && !hasError && (
        <p className="text-sm text-muted-foreground">
          {RECONCILE_VIEW_COPY.loading}
        </p>
      )}

      {!isLoading && !hasError && (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <section className="space-y-6">
            <h2 className="text-lg font-semibold">
              {RECONCILE_VIEW_COPY.inputsHeading}
            </h2>
            {hasInvestmentTierAccounts && (
              <p className="text-sm text-muted-foreground">
                {RECONCILE_VIEW_COPY.investmentTierNote}
              </p>
            )}
            <ReconcileBalanceInputsView
              accountBalances={accountBalances}
              accounts={cashAccounts}
              expenseAmounts={expenseAmounts}
              expenses={expenses}
              onAccountBalanceChange={onAccountBalanceChange}
              onExpenseAmountChange={onExpenseAmountChange}
            />
            {cards.length > 0 && (
              <ReconcileCardInputsView
                cardBalances={cardBalances}
                cards={cards}
                onCardBalancesChange={onCardBalancesChange}
              />
            )}
            <ReconcileInvestmentInputsView
              alreadyInvested={alreadyInvested}
              holdingBalances={holdingBalances}
              holdings={holdings}
              onAlreadyInvestedChange={onAlreadyInvestedChange}
              onHoldingBalanceChange={onHoldingBalanceChange}
            />
            <ReconcileSaveBarView {...saveBar} />
          </section>

          {outcome.result === undefined ? (
            <ReconcileMissingInputsView
              accounts={cashAccounts}
              cards={cards}
              completeness={outcome.completeness}
              expenses={expenses}
              holdings={holdings}
              holdingsNeeded={outcome.holdingsNeeded}
              missingCardIds={outcome.missingCardIds}
              missingHoldingIds={outcome.missingHoldingIds}
            />
          ) : (
            <div className="space-y-3">
              {resultChangedSinceSave && (
                <p className="text-sm text-muted-foreground">
                  {RECONCILE_VIEW_COPY.resultChangedSinceSave}
                </p>
              )}
              <ReconcileResultsView
                holdings={holdings}
                posture={posture}
                result={outcome.result}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
