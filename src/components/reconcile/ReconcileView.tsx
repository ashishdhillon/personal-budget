"use client";

import { useId } from "react";

import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { ReconcileCardInputsView } from "@/components/reconcile/ReconcileCardInputsView";
import { ReconcileInvestmentInputsView } from "@/components/reconcile/ReconcileInvestmentInputsView";
import { ReconcileMonthPickerView } from "@/components/reconcile/ReconcileMonthPickerView";
import { ReconcileOutcomeView } from "@/components/reconcile/ReconcileOutcomeView";
import {
  ReconcileSaveBarView,
  type ReconcileSaveBarViewProps,
} from "@/components/reconcile/ReconcileSaveBarView";
import {
  ReconcileSavedElsewhereView,
  type ReconcileSavedElsewhereViewProps,
} from "@/components/reconcile/ReconcileSavedElsewhereView";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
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
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import type { SavedResultDifference } from "@/lib/reconciliation/saved-month-status";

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
  hasNoLedgers?: boolean;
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
  onEditExpense: (expense: ReconciliationExpense) => void;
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
  refreshFailed?: boolean;
  /** Save state of the month's entries. */
  saveBar: Omit<ReconcileSaveBarViewProps, "mustChoose">;
  /**
   * Set while the user has to choose between the values here and a newer saved
   * copy. The inputs and Save are off until then.
   */
  savedElsewhere?: ReconcileSavedElsewhereViewProps;
  savedExpenseAmounts?: Record<string, number>;
  /** Set when the result is the saved one and today's would differ. */
  savedResultDifference?: SavedResultDifference;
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
  hasNoLedgers = false,
  holdingBalances,
  holdings,
  isLoading = false,
  month,
  onAccountBalanceChange,
  onAlreadyInvestedChange,
  onCardBalancesChange,
  onEditExpense,
  onExpenseAmountChange,
  onHoldingBalanceChange,
  onMonthChange,
  onNewExpense,
  outcome,
  posture,
  refreshFailed = false,
  saveBar,
  savedElsewhere,
  savedExpenseAmounts,
  savedResultDifference,
}: ReconcileViewProps) {
  const inputsHeadingId = useId();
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
          <ReconcileMonthPickerView
            disabled={saveBar.isSaving}
            hasUnsavedChanges={saveBar.hasUnsavedChanges}
            month={month}
            onMonthChange={onMonthChange}
          />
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
            <h2 id={inputsHeadingId} className="text-lg font-semibold">
              {RECONCILE_VIEW_COPY.inputsHeading}
            </h2>
            {hasInvestmentTierAccounts && (
              <p className="text-sm text-muted-foreground">
                {RECONCILE_VIEW_COPY.investmentTierNote}
              </p>
            )}
            {savedElsewhere !== undefined && (
              <ReconcileSavedElsewhereView {...savedElsewhere} />
            )}
            <fieldset
              aria-labelledby={inputsHeadingId}
              className="min-w-0 space-y-6"
              disabled={savedElsewhere !== undefined}
            >
              <ReconcileBalanceInputsView
                accountBalances={accountBalances}
                accounts={cashAccounts}
                expenseAmounts={expenseAmounts}
                expenses={expenses}
                onAccountBalanceChange={onAccountBalanceChange}
                onEditExpense={onEditExpense}
                onExpenseAmountChange={onExpenseAmountChange}
                savedExpenseAmounts={savedExpenseAmounts}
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
            </fieldset>
            <ReconcileSaveBarView
              {...saveBar}
              mustChoose={savedElsewhere !== undefined}
            />
          </section>

          <ReconcileOutcomeView
            accounts={cashAccounts}
            cards={cards}
            hasNoLedgers={hasNoLedgers}
            holdings={holdings}
            outcome={outcome}
            posture={posture}
            refreshFailed={refreshFailed}
            savedResultDifference={savedResultDifference}
          />
        </div>
      )}
    </div>
  );
}
