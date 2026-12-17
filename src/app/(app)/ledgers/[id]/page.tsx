"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";

import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import { LedgerNotFound } from "@/components/ledger-detail/LedgerNotFound";
import { toLoadState } from "@/components/ledger-detail/load-state";
import {
  AddExpenseDialog,
  EditTransactionDialog,
} from "@/components/ledger-transactions";
import { AddDepositDialog } from "@/components/ledgers";
import { NewSavingsGoalDialog } from "@/components/savings-goals";
import { useAuth } from "@/hooks/use-auth";
import { useCreateDeposit } from "@/hooks/use-create-deposit";
import { useCreateTransaction } from "@/hooks/use-create-transaction";
import { useDeleteSavingsGoal } from "@/hooks/use-delete-savings-goal";
import { useDeleteTransaction } from "@/hooks/use-delete-transaction";
import { useFundedSavingsGoals } from "@/hooks/use-funded-savings-goals";
import { invalidateLedgers, useLedgers } from "@/hooks/use-ledgers";
import { useTransactions } from "@/hooks/use-transactions";
import { useUpdateSavingsGoal } from "@/hooks/use-update-savings-goal";
import { useUpdateTransaction } from "@/hooks/use-update-transaction";
import type {
  BudgetLedgerTransaction,
  NewBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import type { Ledger, UpdateLedgerInput } from "@/lib/types";
import { updateLedger } from "@/services/ledgers";
import { createSavingsGoal } from "@/services/savings-goals";

type DepositInput = Omit<NewBudgetLedgerTransaction, "type">;

export default function LedgerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();

  const {
    ledgers,
    isLoading: ledgersLoading,
    error: ledgersError,
  } = useLedgers(uid);
  const {
    transactions,
    isLoading: txLoading,
    error: txError,
  } = useTransactions(uid, id);
  const { addExpense, isSubmitting: isExpenseSubmitting } =
    useCreateTransaction(uid, id);
  const { mutateAsync: createDeposit, isPending: isDepositPending } =
    useCreateDeposit(uid, id);
  const { mutate: deleteTransaction } = useDeleteTransaction(uid, id);
  const {
    savingsGoals,
    isLoading: goalsLoading,
    error: goalsError,
  } = useFundedSavingsGoals(uid, id);
  const { editGoal, reorderGoal } = useUpdateSavingsGoal(uid, id);
  const { mutate: deleteGoal } = useDeleteSavingsGoal(uid, id);
  const { mutateAsync: updateTransaction, isPending: isUpdatePending } =
    useUpdateTransaction(uid, id);

  const [depositDialogOpen, setDepositDialogOpen] = useState(false);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<
    BudgetLedgerTransaction | undefined
  >(undefined);

  const budgetLedger = ledgers.find((l) => l.id === id);
  const ledger: Ledger | undefined = budgetLedger
    ? {
        ...budgetLedger,
        ...calculateLedgerBalance({
          ledger: budgetLedger,
          transactions,
        }),
      }
    : undefined;

  const handleAddDeposit = async (data: DepositInput): Promise<void> => {
    await createDeposit(data);
  };

  const handleSaveLedger = async (
    ledgerId: string,
    data: UpdateLedgerInput,
  ): Promise<void> => {
    await updateLedger(ledgerId, data);
    void invalidateLedgers(queryClient, uid);
  };

  const handleAddGoal = async (
    name: string,
    targetAmount: number,
    kind: SavingsGoalKind,
  ): Promise<void> => {
    await createSavingsGoal(uid, id, {
      name,
      targetAmount,
      kind,
      purchases: [],
    });
  };

  if (authLoading || !user) {
    return null;
  }

  // Only a list that loaded without error can say the ledger isn't there.
  const isMissing =
    !ledgersLoading && ledgersError === null && budgetLedger === undefined;

  return isMissing ? (
    <LedgerNotFound />
  ) : (
    <>
      <LedgerDetailView
        ledger={ledger}
        transactions={transactions}
        savingsGoals={savingsGoals}
        // A failed ledgers refetch still leaves the cached ledger to show.
        ledgerState={toLoadState(
          ledgersLoading,
          ledgersError !== null && ledger === undefined,
        )}
        transactionsState={toLoadState(txLoading, txError !== undefined)}
        goalsState={toLoadState(goalsLoading, goalsError !== undefined)}
        onSaveLedger={handleSaveLedger}
        onAddExpense={() => {
          setExpenseDialogOpen(true);
        }}
        onAddDeposit={() => {
          setDepositDialogOpen(true);
        }}
        onAddGoal={() => {
          setGoalDialogOpen(true);
        }}
        onDeleteTransaction={(transactionId, closedGoal) => {
          deleteTransaction({ transactionId, closedGoal });
        }}
        onEditTransaction={(tx) => {
          setEditingTransaction(tx);
        }}
        onDeleteGoal={deleteGoal}
        onEditGoal={editGoal}
        onReorderGoal={reorderGoal}
      />
      <AddDepositDialog
        open={depositDialogOpen}
        onOpenChange={setDepositDialogOpen}
        onSubmit={handleAddDeposit}
        isSubmitting={isDepositPending}
      />
      <AddExpenseDialog
        open={expenseDialogOpen}
        onSubmit={addExpense}
        onClose={() => {
          setExpenseDialogOpen(false);
        }}
        isSubmitting={isExpenseSubmitting}
      />
      <NewSavingsGoalDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        onSubmit={handleAddGoal}
      />
      {editingTransaction !== undefined && (
        <EditTransactionDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) setEditingTransaction(undefined);
          }}
          onSubmit={(data) =>
            updateTransaction({ id: editingTransaction.id, data })
          }
          isSubmitting={isUpdatePending}
          initialDate={editingTransaction.date}
          initialAmount={editingTransaction.amount}
          initialDescription={editingTransaction.description}
          initialNotes={editingTransaction.notes}
        />
      )}
    </>
  );
}
