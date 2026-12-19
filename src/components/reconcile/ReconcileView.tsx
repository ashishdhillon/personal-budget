"use client";

import { useId } from "react";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { ReconcileCardInputsView } from "@/components/reconcile/ReconcileCardInputsView";
import { ReconcileClosedMonthView } from "@/components/reconcile/ReconcileClosedMonthView";
import { ReconcileInvestmentInputsView } from "@/components/reconcile/ReconcileInvestmentInputsView";
import { ReconcileMonthPickerView } from "@/components/reconcile/ReconcileMonthPickerView";
import { ReconcileOutcomeView } from "@/components/reconcile/ReconcileOutcomeView";
import {
  ReconcileSaveStatusView,
  type ReconcileSaveStatusViewProps,
} from "@/components/reconcile/ReconcileSaveStatusView";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { Button } from "@/components/ui/button";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import type { FieldSave } from "@/lib/reconciliation/input-draft-status";
import type { InputFieldKey } from "@/lib/reconciliation/input-fields";
import type { PastMonthValues } from "@/lib/reconciliation/past-month-values";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";

export interface ReconcileViewProps {
  accountBalances: Record<string, number | undefined>;
  accounts: ReconciliationAccount[];
  alreadyInvested: number | undefined;
  cardBalances: Record<string, CardBalances | undefined>;
  cards: CreditCard[];
  /** The month as it closed, shown read-only in place of the inputs. */
  closedMonth?: ClosedMonth;
  expenseAmounts: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  /** How each input's latest edit is saving, by field key. */
  fieldSaves: Record<InputFieldKey, FieldSave>;
  /** Loading any of the data failed. */
  hasError?: boolean;
  hasNoLedgers?: boolean;
  /** A holding couldn't be read, so there is no recommendation. */
  hasUnreadableHolding: boolean;
  holdingBalances: Record<string, number | undefined>;
  holdings: InvestmentAccount[];
  /** Accounts, cards, expenses, ledgers, posture or the month's inputs are still loading. */
  isLoading?: boolean;
  /**
   * The month has ended or closed, so it is read-only: as it closed, or with
   * nothing entered if `closedMonth` is absent.
   */
  isMonthOver?: boolean;
  /** The month is over, but its snapshot can't be shown: unreadable, or the server didn't close it. */
  isUnshowable?: boolean;
  /** `YYYY-MM`: the furthest month ahead the month picker can reach. */
  latestMonth: string;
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
  /** Focus left the inputs, so the edits made in them can be saved now. */
  onInputsBlur?: () => void;
  onMonthChange: (month: string) => void;
  onNewExpense?: () => void;
  /** Resends the month's failed edits, from a field's failed mark. */
  onRetrySave: () => void;
  outcome: ReconciliationOutcome;
  /** Last month's values, hinted beside this month's inputs. */
  pastMonth?: PastMonthValues;
  posture: Posture;
  refreshFailed?: boolean;
  /** How the month's inputs are saving. */
  saveStatus: ReconcileSaveStatusViewProps;
}

export function ReconcileView({
  accountBalances,
  accounts,
  alreadyInvested,
  cardBalances,
  cards,
  closedMonth,
  expenseAmounts,
  expenses,
  fieldSaves,
  hasError = false,
  hasNoLedgers = false,
  hasUnreadableHolding,
  holdingBalances,
  holdings,
  isLoading = false,
  isMonthOver = false,
  isUnshowable = false,
  latestMonth,
  month,
  onAccountBalanceChange,
  onAlreadyInvestedChange,
  onCardBalancesChange,
  onEditExpense,
  onExpenseAmountChange,
  onHoldingBalanceChange,
  onInputsBlur,
  onMonthChange,
  onNewExpense,
  onRetrySave,
  outcome,
  pastMonth,
  posture,
  refreshFailed = false,
  saveStatus,
}: ReconcileViewProps) {
  const inputsHeadingId = useId();
  const cashAccounts = accounts.filter((a) => CASH_TIERS.has(a.tier));
  // Investment-tier accounts are retired in favour of holdings (#663).
  const hasInvestmentTierAccounts = cashAccounts.length < accounts.length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <div className="space-y-6">
        <PageBreadcrumb current={RECONCILE_VIEW_COPY.pageHeading} />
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
              latestMonth={latestMonth}
              month={month}
              onMonthChange={onMonthChange}
            />
            {/* Hidden, not removed, on a month that is over, so the month
              arrows stay in place while stepping through months. */}
            {onNewExpense !== undefined && (
              <Button
                type="button"
                variant="outline"
                aria-hidden={isMonthOver}
                className={isMonthOver ? "invisible" : undefined}
                disabled={isMonthOver}
                tabIndex={isMonthOver ? -1 : undefined}
                onClick={onNewExpense}
              >
                {RECONCILE_VIEW_COPY.actionNewExpense}
              </Button>
            )}
          </div>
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

      {!isLoading && !hasError && isMonthOver && (
        <ReconcileClosedMonthView
          closed={closedMonth}
          isUnshowable={isUnshowable}
          month={month}
        />
      )}

      {!isLoading && !hasError && !isMonthOver && (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <section className="space-y-6">
            <div>
              <h2 id={inputsHeadingId} className="text-lg font-semibold">
                {RECONCILE_VIEW_COPY.inputsHeading}
              </h2>
              <ReconcileSaveStatusView {...saveStatus} />
            </div>
            {hasInvestmentTierAccounts && (
              <p className="text-sm text-muted-foreground">
                {RECONCILE_VIEW_COPY.investmentTierNote}
              </p>
            )}
            <fieldset
              aria-labelledby={inputsHeadingId}
              className="min-w-0 space-y-6"
              onBlur={onInputsBlur}
            >
              <ReconcileBalanceInputsView
                accountBalances={accountBalances}
                accounts={cashAccounts}
                expenseAmounts={expenseAmounts}
                expenses={expenses}
                fieldSaves={fieldSaves}
                onRetrySave={onRetrySave}
                onAccountBalanceChange={onAccountBalanceChange}
                onEditExpense={onEditExpense}
                onExpenseAmountChange={onExpenseAmountChange}
                pastExpenseAmounts={pastMonth?.expenseAmounts}
              />
              {cards.length > 0 && (
                <ReconcileCardInputsView
                  cardBalances={cardBalances}
                  cards={cards}
                  fieldSaves={fieldSaves}
                  onRetrySave={onRetrySave}
                  onCardBalancesChange={onCardBalancesChange}
                  pastStatementBalances={pastMonth?.statementBalances}
                />
              )}
              <ReconcileInvestmentInputsView
                alreadyInvested={alreadyInvested}
                fieldSaves={fieldSaves}
                onRetrySave={onRetrySave}
                hasUnreadableHolding={hasUnreadableHolding}
                holdingBalances={holdingBalances}
                holdings={holdings}
                onAlreadyInvestedChange={onAlreadyInvestedChange}
                onHoldingBalanceChange={onHoldingBalanceChange}
              />
            </fieldset>
          </section>

          <ReconcileOutcomeView
            accounts={cashAccounts}
            cards={cards}
            hasNoLedgers={hasNoLedgers}
            hasUnreadableHolding={hasUnreadableHolding}
            holdings={holdings}
            outcome={outcome}
            posture={posture}
            refreshFailed={refreshFailed}
          />
        </div>
      )}
    </div>
  );
}
