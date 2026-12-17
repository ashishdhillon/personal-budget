"use client";

import { useId } from "react";

import { CurrencyInput } from "@/components/currency-input";
import { InfoTooltip } from "@/components/info-tooltip";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { ReconcileFieldSaveView } from "@/components/reconcile/ReconcileFieldSaveView";
import { ReconcileFixedExpenseView } from "@/components/reconcile/ReconcileFixedExpenseView";
import { ReconcilePastMonthHintView } from "@/components/reconcile/ReconcilePastMonthHintView";
import { Label } from "@/components/ui/label";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { hasFixedAmount } from "@/lib/reconciliation/fixed-expenses";
import type { FieldSave } from "@/lib/reconciliation/input-draft-status";
import {
  amountKey,
  type InputFieldKey,
} from "@/lib/reconciliation/input-fields";

export interface ReconcileBalanceInputsViewProps {
  accounts: ReconciliationAccount[];
  accountBalances: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  expenseAmounts: Record<string, number | undefined>;
  /** How each field's latest edit is saving, by field key. */
  fieldSaves?: Record<InputFieldKey, FieldSave>;
  /** Resends the month's failed edits, from a field's failed mark. */
  onRetrySave?: () => void;
  onAccountBalanceChange: (
    accountId: string,
    balance: number | undefined,
  ) => void;
  onEditExpense: (expense: ReconciliationExpense) => void;
  onExpenseAmountChange: (
    expenseId: string,
    amount: number | undefined,
  ) => void;
  /** Last month's entered bill amounts, by expense id, shown as hints. */
  pastExpenseAmounts?: Record<string, number>;
}

export function ReconcileBalanceInputsView({
  accounts,
  accountBalances,
  expenses,
  expenseAmounts,
  fieldSaves = {},
  onRetrySave,
  onAccountBalanceChange,
  onEditExpense,
  onExpenseAmountChange,
  pastExpenseAmounts = {},
}: ReconcileBalanceInputsViewProps) {
  const instanceId = useId();
  // Expenses that aren't set aside don't affect the targets, so need no amount.
  const expensesToShow = expenses.filter(
    (e) => e.type !== ReconciliationExpenseType.NotSetAside,
  );
  const isEmpty = accounts.length === 0 && expensesToShow.length === 0;

  return isEmpty ? (
    <p className="text-sm text-muted-foreground">
      {RECONCILE_BALANCE_INPUTS_COPY.emptyState}
    </p>
  ) : (
    <div className="space-y-6">
      {accounts.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold">
            {RECONCILE_BALANCE_INPUTS_COPY.accountsSectionHeading}
          </h3>
          <ul className="space-y-3">
            {accounts.map((account) => {
              const inputId = `${instanceId}-account-balance-${account.id}`;
              const currentValue = accountBalances[account.id];
              return (
                <li key={account.id} className="flex items-center gap-3">
                  <Label
                    htmlFor={inputId}
                    className="min-w-0 flex-1 truncate text-sm"
                  >
                    {account.name}
                  </Label>
                  <CurrencyInput
                    id={inputId}
                    step="0.01"
                    aria-label={RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel(
                      account.name,
                    )}
                    aria-describedby={`${inputId}-save`}
                    className="w-36 text-right"
                    value={currentValue ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onAccountBalanceChange(
                        account.id,
                        raw === "" ? undefined : Number(raw),
                      );
                    }}
                  />
                  <ReconcileFieldSaveView
                    id={`${inputId}-save`}
                    label={account.name}
                    onRetry={onRetrySave}
                    save={fieldSaves[amountKey("accountBalances", account.id)]}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {expensesToShow.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold">
            {RECONCILE_BALANCE_INPUTS_COPY.expensesSectionHeading}
          </h3>
          <ul className="space-y-3">
            {expensesToShow.map((expense) => {
              const inputId = `${instanceId}-expense-amount-${expense.id}`;
              const currentValue = expenseAmounts[expense.id];
              return hasFixedAmount(expense) ? (
                <ReconcileFixedExpenseView
                  key={expense.id}
                  amount={expense.typicalAmount}
                  name={expense.name}
                  onEdit={() => {
                    onEditExpense(expense);
                  }}
                />
              ) : (
                <li key={expense.id} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Label htmlFor={inputId} className="block truncate text-sm">
                      {expense.name}
                    </Label>
                    <ReconcilePastMonthHintView
                      amount={pastExpenseAmounts[expense.id]}
                      id={`${inputId}-past`}
                    />
                  </div>
                  {currentValue === undefined && (
                    <InfoTooltip
                      className="text-xs text-muted-foreground"
                      label={RECONCILE_BALANCE_INPUTS_COPY.estimatedHint}
                    >
                      {RECONCILE_BALANCE_INPUTS_COPY.estimatedMarker}
                    </InfoTooltip>
                  )}
                  <CurrencyInput
                    id={inputId}
                    step="0.01"
                    aria-label={RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel(
                      expense.name,
                    )}
                    aria-describedby={
                      pastExpenseAmounts[expense.id] === undefined
                        ? `${inputId}-save`
                        : `${inputId}-past ${inputId}-save`
                    }
                    className="w-36 text-right"
                    placeholderAmount={expense.typicalAmount}
                    value={currentValue ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onExpenseAmountChange(
                        expense.id,
                        raw === "" ? undefined : Number(raw),
                      );
                    }}
                  />
                  <ReconcileFieldSaveView
                    id={`${inputId}-save`}
                    label={expense.name}
                    onRetry={onRetrySave}
                    save={fieldSaves[amountKey("expenseAmounts", expense.id)]}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
