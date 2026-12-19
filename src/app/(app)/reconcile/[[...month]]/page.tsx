"use client";

import { useMemo, useState } from "react";

import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { EditExpenseDialog } from "@/components/reconcile/EditExpenseDialog";
import { ReconcileView } from "@/components/reconcile/ReconcileView";
import { useAuth } from "@/hooks/use-auth";
import { useCloseEndedMonths } from "@/hooks/use-close-ended-months";
import { usePastMonthValues } from "@/hooks/use-past-month-values";
import { useReconcileMonth } from "@/hooks/use-reconcile-month";
import { useReconciliation } from "@/hooks/use-reconciliation";
import { useReconciliationInputs } from "@/hooks/use-reconciliation-inputs";
import { hasIsoMonthEndedEverywhere } from "@/lib/dates";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { withFixedAmounts } from "@/lib/reconciliation/fixed-expenses";
import { latestReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import {
  createReconciliationExpense,
  updateReconciliationExpense,
} from "@/services/reconciliation-expenses";

// One route serves /reconcile and /reconcile/YYYY/MM. Months are stepped through
// with `history.pushState` (`useReconcileMonth`), because a real navigation would
// load the page anew and lose edits that failed to save.
export default function ReconcilePage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ReconciliationExpense>();
  const { month, setMonth } = useReconcileMonth();
  const inputs = useReconciliationInputs(uid, month);
  const { shown } = inputs;
  const entries = useMemo(
    () => ({
      accountBalances: shown.accountBalances,
      alreadyInvestedThisMonth: shown.alreadyInvested ?? 0,
      cardBalances: shown.cardBalances,
      expenseAmounts: shown.expenseAmounts,
      holdingBalances: shown.holdingBalances,
    }),
    [shown],
  );
  const reconciliation = useReconciliation(uid, month, entries);
  const pastMonth = usePastMonthValues(uid, month);
  const { expenses } = reconciliation;
  const hasEnded = hasIsoMonthEndedEverywhere(month, new Date());
  const hasClosed = inputs.closed !== undefined || inputs.closedUnreadable;
  // An ended month with inputs waits for its `closed` snapshot, unless the
  // server says it is still open.
  const awaitsClose = hasEnded && inputs.hasRecord && !hasClosed;
  const closing = useCloseEndedMonths(uid, awaitsClose ? month : undefined);
  const isClosing = awaitsClose && !closing.stillOpen && !closing.failed;
  // The server refused an edit: the month has ended, whatever this clock says.
  const isMonthOver =
    hasClosed || inputs.isRefused || (hasEnded && !closing.stillOpen);
  // It ended with inputs, but the server couldn't close it, so there is no
  // snapshot to show.
  const isUnshowable =
    inputs.closedUnreadable ||
    (!hasClosed && inputs.hasRecord && (closing.failed || inputs.isRefused));

  if (authLoading || !user) return null;

  return (
    <>
      <ReconcileView
        accountBalances={shown.accountBalances}
        accounts={reconciliation.accounts}
        alreadyInvested={shown.alreadyInvested}
        cardBalances={shown.cardBalances}
        cards={reconciliation.cards}
        closedMonth={inputs.closed}
        isUnshowable={isUnshowable}
        expenseAmounts={withFixedAmounts(shown.expenseAmounts, expenses)}
        expenses={expenses}
        fieldSaves={inputs.fieldSaves}
        onRetrySave={inputs.retry}
        hasError={
          reconciliation.error !== undefined ||
          inputs.error !== undefined ||
          (isClosing && closing.error !== undefined)
        }
        hasNoLedgers={reconciliation.hasNoLedgers}
        hasUnreadableHolding={reconciliation.hasUnreadableHolding}
        holdingBalances={shown.holdingBalances}
        holdings={reconciliation.holdings}
        isLoading={
          reconciliation.isLoading ||
          !inputs.isLoaded ||
          isClosing ||
          pastMonth.isLoading
        }
        isMonthOver={isMonthOver}
        latestMonth={latestReconciliationMonth()}
        month={month}
        onAccountBalanceChange={(accountId, balance) => {
          inputs.setAmount("accountBalances", accountId, balance);
        }}
        onAlreadyInvestedChange={inputs.setAlreadyInvested}
        onCardBalancesChange={inputs.setCardBalances}
        onEditExpense={setEditingExpense}
        onExpenseAmountChange={(expenseId, amount) => {
          inputs.setAmount("expenseAmounts", expenseId, amount);
        }}
        onHoldingBalanceChange={(holdingId, balance) => {
          inputs.setAmount("holdingBalances", holdingId, balance);
        }}
        onInputsBlur={inputs.flush}
        onMonthChange={(nextMonth) => {
          inputs.flushAll();
          setMonth(nextMonth);
        }}
        onNewExpense={() => {
          setExpenseDialogOpen(true);
        }}
        outcome={reconciliation.outcome}
        pastMonth={pastMonth.values}
        posture={reconciliation.posture}
        refreshFailed={reconciliation.refreshFailed}
        saveStatus={{
          status: inputs.saveStatus,
          updatedAt: inputs.updatedAt,
        }}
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
