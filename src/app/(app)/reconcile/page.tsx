"use client";

import { useState } from "react";

import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { editedValues } from "@/components/reconcile/edited-values";
import { EditExpenseDialog } from "@/components/reconcile/EditExpenseDialog";
import { ReconcileView } from "@/components/reconcile/ReconcileView";
import { useAuth } from "@/hooks/use-auth";
import { useNewerSavedCopy } from "@/hooks/use-newer-saved-copy";
import { useReconciliation } from "@/hooks/use-reconciliation";
import { useReconciliationEntries } from "@/hooks/use-reconciliation-entries";
import { useSaveReconciliation } from "@/hooks/use-save-reconciliation";
import { useSavedReconciliation } from "@/hooks/use-saved-reconciliation";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { withFixedAmounts } from "@/lib/reconciliation/fixed-expenses";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import {
  entriesMatchSaved,
  toSaveReconciliationInput,
} from "@/lib/reconciliation/save-reconciliation";
import { savedMonthStatus } from "@/lib/reconciliation/saved-month-status";
import {
  createReconciliationExpense,
  updateReconciliationExpense,
} from "@/services/reconciliation-expenses";
import { ReconciliationConflictError } from "@/services/reconciliations";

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
    continueFromSaved,
    entries,
    isLoaded,
    keepEdits,
    keptEntries,
    loadSaved,
    markSaveUnconfirmed,
    reload,
    saveUnconfirmed,
    setAlreadyInvested,
    setAmounts,
    setCardBalances,
    startedFrom,
  } = useReconciliationEntries({ month, savedQuery, uid });
  const reconciliation = useReconciliation(uid, month, entries);
  const { expenses } = reconciliation;
  const { result } = reconciliation.outcome;
  const changes = editedValues({
    ...reconciliation,
    entries: keptEntries,
    saved,
  });
  const mustChoose = useNewerSavedCopy({
    continueFromSaved,
    hasEdits: changes.length > 0,
    isReady:
      isLoaded &&
      savedQuery.data !== undefined &&
      !saveMutation.isPending &&
      !reconciliation.isLoading &&
      reconciliation.error === undefined,
    lastSaved: saveMutation.data,
    loadSaved,
    saved,
    startedFrom,
  });
  const refreshFailed =
    reconciliation.cardsRefreshFailed || savedQuery.isRefetchError;
  const status = savedMonthStatus({
    currentMonth: currentReconciliationMonth(),
    entries,
    expenses,
    figuresAreCurrent:
      !refreshFailed &&
      !reconciliation.isRefreshing &&
      savedQuery.fetchStatus === "idle",
    month,
    result,
    saved,
  });
  const { savedResult } = status;
  const isConflict = saveMutation.error instanceof ReconciliationConflictError;
  const failedSave = saveMutation.variables;
  // A failed save no longer matters once a newer copy has loaded. The next edit
  // then answers a conflict, as does finding the same values in that copy.
  const hasNewerCopy =
    saved?.savedAt.getTime() !== failedSave?.replacesSavedAt?.getTime();
  const isAlreadySaved =
    saved !== undefined &&
    failedSave !== undefined &&
    entriesMatchSaved(failedSave.input, saved);

  const handleSave = () => {
    const fixedAmounts = withFixedAmounts(
      {},
      expenses,
      entries.keptExpenseAmounts,
    );
    const input = toSaveReconciliationInput(
      {
        ...entries,
        expenseAmounts: { ...entries.expenseAmounts, ...fixedAmounts },
      },
      result,
    );
    saveMutation.mutate(
      { input, replacesSavedAt: startedFrom?.savedAt },
      {
        // Keep what was saved, in case an expense is later deleted or made
        // varying: its amount would then be compared with the saved one. Leave
        // any amount entered during the save.
        onSuccess: () => {
          setAmounts("expenseAmounts", fixedAmounts, entries.expenseAmounts);
        },
        onError: (error) => {
          if (error instanceof ReconciliationConflictError) return;
          markSaveUnconfirmed({ fixedExpenseIds: Object.keys(fixedAmounts) });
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
        expenseAmounts={status.expenseAmounts}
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
          setAmounts("accountBalances", { [accountId]: balance });
        }}
        onAlreadyInvestedChange={setAlreadyInvested}
        onCardBalancesChange={setCardBalances}
        onEditExpense={setEditingExpense}
        onExpenseAmountChange={(expenseId, amount) => {
          setAmounts("expenseAmounts", { [expenseId]: amount });
        }}
        onHoldingBalanceChange={(holdingId, balance) => {
          setAmounts("holdingBalances", { [holdingId]: balance });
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
          canUpdateResult: status.canUpdateResult,
          // Until a month has loaded, the values are still another month's.
          hasUnsavedChanges: isLoaded && status.hasUnsavedChanges,
          isComplete: (savedResult ?? result) !== undefined,
          isSaving: saveMutation.isPending,
          removesResult: isLoaded && status.removesResult,
          resultNowAvailable: status.resultNowAvailable,
          onSave: handleSave,
          saveConflicted:
            isConflict &&
            !(hasNewerCopy && (status.hasUnsavedChanges || isAlreadySaved)),
          saveFailed: saveMutation.isError && !isConflict && !hasNewerCopy,
          savedAt: saved?.savedAt,
        }}
        savedElsewhere={
          mustChoose
            ? {
                changes,
                onKeepEdits: () => {
                  keepEdits();
                  saveMutation.reset();
                },
                onUseSaved: () => {
                  loadSaved();
                  saveMutation.reset();
                },
                savedAt: saved?.savedAt,
                saveUnconfirmed,
              }
            : undefined
        }
        savedExpenseAmounts={saved?.expenseAmounts}
        savedResultDifference={status.savedResultDifference}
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
