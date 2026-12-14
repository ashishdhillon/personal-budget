"use client";

import { useState } from "react";

import { ExpensesView } from "@/components/expenses/ExpensesView";
import type { CreateExpenseInput } from "@/components/reconcile/CreateExpenseDialog";
import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { DeleteExpenseDialog } from "@/components/reconcile/DeleteExpenseDialog";
import { DELETE_EXPENSE_DIALOG_COPY } from "@/components/reconcile/DeleteExpenseDialog.copy";
import type { EditExpenseInput } from "@/components/reconcile/EditExpenseDialog";
import { EditExpenseDialog } from "@/components/reconcile/EditExpenseDialog";
import { useAuth } from "@/hooks/use-auth";
import { useCreditCards } from "@/hooks/use-credit-cards";
import { useReconciliationExpenses } from "@/hooks/use-reconciliation-expenses";
import { unlinkMissingCards } from "@/lib/credit-cards/available-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  createReconciliationExpense,
  deleteReconciliationExpense,
  updateReconciliationExpense,
} from "@/services/reconciliation-expenses";

export default function ExpensesPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const { reconciliationExpenses, isLoading, error } =
    useReconciliationExpenses(uid);
  const { loadedCards } = useCreditCards(uid, reconciliationExpenses);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<
    ReconciliationExpense | undefined
  >(undefined);
  const [deletingExpense, setDeletingExpense] = useState<
    ReconciliationExpense | undefined
  >(undefined);
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);
  const [isDeleting, setIsDeleting] = useState(false);

  if (authLoading || !user) return null;

  async function handleCreate(data: CreateExpenseInput): Promise<void> {
    await createReconciliationExpense(uid, data);
  }

  async function handleUpdate(
    id: string,
    data: EditExpenseInput,
  ): Promise<void> {
    await updateReconciliationExpense(uid, id, data);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deletingExpense) return;
    setDeleteError(undefined);
    setIsDeleting(true);
    try {
      await deleteReconciliationExpense(uid, deletingExpense.id);
      setDeletingExpense(undefined);
    } catch {
      setDeleteError(DELETE_EXPENSE_DIALOG_COPY.deleteError);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <ExpensesView
        cards={loadedCards}
        expenses={unlinkMissingCards(reconciliationExpenses, loadedCards)}
        hasError={error !== undefined}
        isLoading={isLoading}
        onAddExpense={() => {
          setCreateDialogOpen(true);
        }}
        onDeleteExpense={setDeletingExpense}
        onEditExpense={setEditingExpense}
      />

      <CreateExpenseDialog
        cards={loadedCards}
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreate}
      />

      <EditExpenseDialog
        cards={loadedCards}
        key={editingExpense?.id ?? "none"}
        open={editingExpense !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditingExpense(undefined);
        }}
        expense={editingExpense}
        onSubmit={handleUpdate}
      />

      <DeleteExpenseDialog
        open={deletingExpense !== undefined}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeletingExpense(undefined);
            setDeleteError(undefined);
          }
        }}
        expenseName={deletingExpense?.name ?? ""}
        onConfirm={() => void handleConfirmDelete()}
        isDeleting={isDeleting}
        deleteError={deleteError}
      />
    </>
  );
}
