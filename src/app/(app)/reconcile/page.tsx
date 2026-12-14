"use client";

import { useMemo, useState } from "react";

import type { CreateExpenseInput } from "@/components/reconcile/CreateExpenseDialog";
import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { ReconcileView } from "@/components/reconcile/ReconcileView";
import { useAuth } from "@/hooks/use-auth";
import { useReconciliation } from "@/hooks/use-reconciliation";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import { createReconciliationExpense } from "@/services/reconciliation-expenses";

export default function ReconcilePage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [month, setMonth] = useState(currentReconciliationMonth);
  const [accountBalances, setAccountBalances] = useState<
    Record<string, number | undefined>
  >({});
  const [expenseAmounts, setExpenseAmounts] = useState<
    Record<string, number | undefined>
  >({});
  const [holdingBalances, setHoldingBalances] = useState<
    Record<string, number | undefined>
  >({});
  const [alreadyInvested, setAlreadyInvested] = useState<number | undefined>(
    undefined,
  );

  const entries = useMemo(
    () => ({
      accountBalances,
      alreadyInvestedThisMonth: alreadyInvested ?? 0,
      expenseAmounts,
      holdingBalances,
    }),
    [accountBalances, alreadyInvested, expenseAmounts, holdingBalances],
  );
  const reconciliation = useReconciliation(uid, month, entries);

  const handleCreateExpense = async (data: CreateExpenseInput) => {
    if (authLoading || !user) throw new Error("User is not authenticated");
    await createReconciliationExpense(user.uid, {
      name: data.name,
      type: data.type,
      typicalAmount: data.typicalAmount,
    });
  };

  if (authLoading || !user) return null;

  return (
    <>
      <ReconcileView
        accountBalances={accountBalances}
        accounts={reconciliation.accounts}
        alreadyInvested={alreadyInvested}
        expenseAmounts={expenseAmounts}
        expenses={reconciliation.expenses}
        hasError={reconciliation.error !== undefined}
        holdingBalances={holdingBalances}
        holdings={reconciliation.holdings}
        isLoading={reconciliation.isLoading}
        month={month}
        onAccountBalanceChange={(accountId, balance) => {
          setAccountBalances((prev) => ({ ...prev, [accountId]: balance }));
        }}
        onAlreadyInvestedChange={setAlreadyInvested}
        onExpenseAmountChange={(expenseId, amount) => {
          setExpenseAmounts((prev) => ({ ...prev, [expenseId]: amount }));
        }}
        onHoldingBalanceChange={(holdingId, balance) => {
          setHoldingBalances((prev) => ({ ...prev, [holdingId]: balance }));
        }}
        onMonthChange={(nextMonth) => {
          setMonth(nextMonth);
          setAccountBalances({});
          setExpenseAmounts({});
          setHoldingBalances({});
          setAlreadyInvested(undefined);
        }}
        onNewExpense={() => {
          setExpenseDialogOpen(true);
        }}
        outcome={reconciliation.outcome}
        posture={reconciliation.posture}
      />
      <CreateExpenseDialog
        open={expenseDialogOpen}
        onOpenChange={setExpenseDialogOpen}
        onSubmit={handleCreateExpense}
      />
    </>
  );
}
