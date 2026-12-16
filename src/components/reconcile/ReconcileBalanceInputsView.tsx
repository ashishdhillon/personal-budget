"use client";

import { useId } from "react";

import { InfoTooltip } from "@/components/info-tooltip";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { ReconcileFixedExpenseView } from "@/components/reconcile/ReconcileFixedExpenseView";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { currencyFormatter } from "@/lib/formatters";
import { hasFixedAmount } from "@/lib/reconciliation/fixed-expenses";

export interface ReconcileBalanceInputsViewProps {
  accounts: ReconciliationAccount[];
  accountBalances: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  expenseAmounts: Record<string, number | undefined>;
  onAccountBalanceChange: (
    accountId: string,
    balance: number | undefined,
  ) => void;
  onEditExpense: (expense: ReconciliationExpense) => void;
  onExpenseAmountChange: (
    expenseId: string,
    amount: number | undefined,
  ) => void;
  /** The amounts the month was saved with; absent if it never was. */
  savedExpenseAmounts?: Record<string, number>;
}

export function ReconcileBalanceInputsView({
  accounts,
  accountBalances,
  expenses,
  expenseAmounts,
  onAccountBalanceChange,
  onEditExpense,
  onExpenseAmountChange,
  savedExpenseAmounts,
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
                  <Input
                    id={inputId}
                    type="number"
                    step="0.01"
                    aria-label={RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel(
                      account.name,
                    )}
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
                  amount={currentValue ?? expense.typicalAmount}
                  currentAmount={expense.typicalAmount}
                  isSaved={savedExpenseAmounts !== undefined}
                  name={expense.name}
                  onEdit={() => {
                    onEditExpense(expense);
                  }}
                  savedAmount={savedExpenseAmounts?.[expense.id]}
                />
              ) : (
                <li key={expense.id} className="flex items-center gap-3">
                  <Label
                    htmlFor={inputId}
                    className="min-w-0 flex-1 truncate text-sm"
                  >
                    {expense.name}
                  </Label>
                  {currentValue === undefined && (
                    <InfoTooltip
                      className="text-xs text-muted-foreground"
                      label={RECONCILE_BALANCE_INPUTS_COPY.estimatedHint}
                    >
                      {RECONCILE_BALANCE_INPUTS_COPY.estimatedMarker}
                    </InfoTooltip>
                  )}
                  <Input
                    id={inputId}
                    type="number"
                    step="0.01"
                    aria-label={RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel(
                      expense.name,
                    )}
                    className="w-36 text-right"
                    placeholder={currencyFormatter.format(
                      expense.typicalAmount,
                    )}
                    value={currentValue ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onExpenseAmountChange(
                        expense.id,
                        raw === "" ? undefined : Number(raw),
                      );
                    }}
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
