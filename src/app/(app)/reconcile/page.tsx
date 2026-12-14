"use client";

import { useState } from "react";

import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { EditExpenseDialog } from "@/components/reconcile/EditExpenseDialog";
import { ReconcileView } from "@/components/reconcile/ReconcileView";
import { useAuth } from "@/hooks/use-auth";
import { useReconciliation } from "@/hooks/use-reconciliation";
import { useReconciliationEntries } from "@/hooks/use-reconciliation-entries";
import { useSaveReconciliation } from "@/hooks/use-save-reconciliation";
import { useSavedReconciliation } from "@/hooks/use-saved-reconciliation";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  fixedAmountsChanged,
  withFixedAmounts,
  withoutFixedAmounts,
} from "@/lib/reconciliation/fixed-expenses";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import {
  entriesMatchSaved,
  hasEntries,
  sameResult,
  toSaveReconciliationInput,
} from "@/lib/reconciliation/save-reconciliation";
import {
  createReconciliationExpense,
  updateReconciliationExpense,
} from "@/services/reconciliation-expenses";

export default function ReconcilePage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ReconciliationExpense>();
  const [month, setMonth] = useState(currentReconciliationMonth);
  const savedQuery = useSavedReconciliation(uid, month);
  const saveMutation = useSaveReconciliation(uid, month);
  const saved = savedQuery.data ?? undefined;

  const {
    alreadyInvested,
    entries,
    isLoaded,
    isPastMonth,
    reload,
    setAccountBalances,
    setAlreadyInvested,
    setCardBalances,
    setExpenseAmounts,
    setHoldingBalances,
  } = useReconciliationEntries({ month, savedQuery, uid });
  const reconciliation = useReconciliation(uid, month, entries);
  const { expenses } = reconciliation;
  const { result } = reconciliation.outcome;
  // A fixed expense's amount isn't entered here, so it is never an edit.
  const enteredValues = {
    ...entries,
    expenseAmounts: withoutFixedAmounts(entries.expenseAmounts, expenses),
  };
  // A saved month is a record of that month: while its entries are unchanged,
  // show the result it was saved with, even if today's setup would give a
  // different one.
  const entriesUnchanged =
    saved !== undefined &&
    entriesMatchSaved(enteredValues, {
      ...saved,
      expenseAmounts: withoutFixedAmounts(saved.expenseAmounts, expenses),
    });
  const savedResult = entriesUnchanged ? saved.result : undefined;
  // Fixed expenses show the amounts the month was saved with, unless the result
  // shown was worked out from today's.
  const showsSavedAmounts =
    isPastMonth ||
    (entriesUnchanged && (savedResult !== undefined || result === undefined));
  const expenseAmounts = withFixedAmounts(
    entries.expenseAmounts,
    expenses,
    showsSavedAmounts ? saved?.expenseAmounts : undefined,
  );
  const isCurrentMonth = month === currentReconciliationMonth();
  // The current month can still be updated to today's setup. Past months stay
  // as saved unless an entry is edited.
  const savedResultDifference =
    savedResult === undefined || sameResult(result, savedResult)
      ? undefined
      : !isCurrentMonth
        ? "differs"
        : result === undefined
          ? "needsValues"
          : "canUpdate";
  // With no entry edited, don't offer to save while anything shown is being
  // fetched again, or after that failed: a click could store older figures.
  const refreshFailed =
    reconciliation.cardsRefreshFailed || savedQuery.isRefetchError;
  const figuresAreCurrent =
    !refreshFailed &&
    !reconciliation.isRefreshing &&
    savedQuery.fetchStatus === "idle";
  // Fixed amounts can change without changing the result, as when a bill is
  // split in two, or before the month has one.
  const canUpdateFixedAmounts =
    isCurrentMonth &&
    entriesUnchanged &&
    (result !== undefined || saved.result === undefined) &&
    fixedAmountsChanged(saved.expenseAmounts, expenses);
  const canUpdateResult =
    (savedResultDifference === "canUpdate" || canUpdateFixedAmounts) &&
    figuresAreCurrent;
  // A month saved without a result has no figure to protect: once one can be
  // computed, offer to store it.
  const resultNowAvailable =
    entriesUnchanged &&
    saved.result === undefined &&
    result !== undefined &&
    figuresAreCurrent;

  const handleSave = () => {
    const fixedAmounts = withFixedAmounts(
      {},
      expenses,
      entries.keptExpenseAmounts,
    );
    saveMutation.mutate(
      toSaveReconciliationInput(
        {
          ...entries,
          expenseAmounts: { ...entries.expenseAmounts, ...fixedAmounts },
        },
        result,
      ),
      {
        // Keep what was saved, in case an expense is later deleted or made
        // varying: its amount would then be compared with the saved one. Leave
        // any amount entered during the save.
        onSuccess: () => {
          setExpenseAmounts((prev) => ({
            ...prev,
            ...Object.fromEntries(
              Object.entries(fixedAmounts).filter(
                ([id]) => prev[id] === entries.expenseAmounts[id],
              ),
            ),
          }));
        },
      },
    );
  };

  if (authLoading || !user) return null;

  return (
    <>
      <ReconcileView
        accountBalances={entries.accountBalances}
        accounts={reconciliation.accounts}
        alreadyInvested={alreadyInvested}
        cardBalances={entries.cardBalances}
        cards={reconciliation.cards}
        expenseAmounts={expenseAmounts}
        expenses={expenses}
        hasError={
          reconciliation.error !== undefined || savedQuery.isLoadingError
        }
        hasNoLedgers={reconciliation.hasNoLedgers}
        holdingBalances={entries.holdingBalances}
        holdings={reconciliation.holdings}
        isLoading={reconciliation.isLoading || !isLoaded}
        month={month}
        onAccountBalanceChange={(accountId, balance) => {
          setAccountBalances((prev) => ({ ...prev, [accountId]: balance }));
        }}
        onAlreadyInvestedChange={setAlreadyInvested}
        onCardBalancesChange={(cardId, balances) => {
          setCardBalances((prev) => ({ ...prev, [cardId]: balances }));
        }}
        onEditExpense={setEditingExpense}
        onExpenseAmountChange={(expenseId, amount) => {
          setExpenseAmounts((prev) => ({ ...prev, [expenseId]: amount }));
        }}
        onHoldingBalanceChange={(holdingId, balance) => {
          setHoldingBalances((prev) => ({ ...prev, [holdingId]: balance }));
        }}
        onMonthChange={(nextMonth) => {
          setMonth(nextMonth);
          reload();
          saveMutation.reset();
        }}
        onNewExpense={() => {
          setExpenseDialogOpen(true);
        }}
        outcome={
          savedResult === undefined
            ? reconciliation.outcome
            : { ...reconciliation.outcome, result: savedResult }
        }
        posture={reconciliation.posture}
        refreshFailed={refreshFailed}
        saveBar={{
          canUpdateResult,
          hasUnsavedChanges:
            saved === undefined ? hasEntries(enteredValues) : !entriesUnchanged,
          isComplete: (savedResult ?? result) !== undefined,
          isSaving: saveMutation.isPending,
          resultNowAvailable,
          onSave: handleSave,
          saveFailed: saveMutation.isError,
          savedAt: saved?.savedAt,
        }}
        savedExpenseAmounts={saved?.expenseAmounts}
        savedResultDifference={savedResultDifference}
      />
      <CreateExpenseDialog
        cards={reconciliation.loadedCards}
        open={expenseDialogOpen}
        onOpenChange={setExpenseDialogOpen}
        onSubmit={async (data) => {
          await createReconciliationExpense(uid, data);
        }}
      />
      <EditExpenseDialog
        cards={reconciliation.loadedCards}
        expense={editingExpense}
        key={editingExpense?.id ?? "none"}
        onOpenChange={(open) => {
          if (!open) setEditingExpense(undefined);
        }}
        onSubmit={(id, data) => updateReconciliationExpense(uid, id, data)}
        open={editingExpense !== undefined}
      />
    </>
  );
}
