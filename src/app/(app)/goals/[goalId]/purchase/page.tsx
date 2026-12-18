"use client";

import { useQueryClient } from "@tanstack/react-query";
import { use, useMemo, useState } from "react";

import { GoalPurchaseView } from "@/components/goal-purchase";
import { GOAL_PURCHASE_PAGE_COPY } from "@/components/goal-purchase/copy";
import { useAuth } from "@/hooks/use-auth";
import { useDeleteTransaction } from "@/hooks/use-delete-transaction";
import { useFundedSavingsGoal } from "@/hooks/use-funded-savings-goal";
import { invalidateLedgers, useLedgers } from "@/hooks/use-ledgers";
import { useUpdateTransaction } from "@/hooks/use-update-transaction";
import { isGoalOpen } from "@/lib/firebase/schema/savings-goals";
import { computeMonthlyDepositRate } from "@/lib/goal-funding";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import {
  editSavingsGoal,
  type EditSavingsGoalInput,
} from "@/services/goal-edit";
import { closeGoal, reopenGoal, setGoalKind } from "@/services/goal-lifecycle";
import { purchaseGoal, type PurchaseGoalInput } from "@/services/goal-purchase";

interface GoalPurchasePageProps {
  params: Promise<{ goalId: string }>;
}

export default function GoalPurchasePage({ params }: GoalPurchasePageProps) {
  const { goalId } = use(params);
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const queryClient = useQueryClient();
  const {
    goal,
    inflows,
    ledgerGoals,
    fundedLedgerId,
    transactions,
    isLoading: goalLoading,
    error: goalError,
  } = useFundedSavingsGoal(uid, goalId);
  const { ledgers, isLoading: ledgersLoading } = useLedgers(uid);
  // Edits and deletes act on the purchases shown, so they go to the ledger
  // those come from, `fundedLedgerId`. Goal actions take the live `goal`,
  // so they follow a moved goal to its new ledger at once, while the page
  // shows its old ledger until the new one loads (`useFundedSavingsGoal`).
  const { mutateAsync: updateTransaction } = useUpdateTransaction(
    uid,
    fundedLedgerId,
  );
  const { mutateAsync: deleteTransaction } = useDeleteTransaction(
    uid,
    fundedLedgerId,
  );
  const referenceDate = useMemo(() => new Date(), []);
  // Once shown, the page stays up while a moved goal's new ledger loads, so
  // the edit dialog and any half-typed purchase aren't thrown away.
  const [hasLoaded, setHasLoaded] = useState(false);
  const isLoading = authLoading || goalLoading || ledgersLoading;
  if (!hasLoaded && !isLoading) {
    setHasLoaded(true);
  }

  if ((!hasLoaded && isLoading) || !user) {
    return null;
  }

  if (goalError !== undefined) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <p className="text-center text-destructive">
          {GOAL_PURCHASE_PAGE_COPY.errorMessage}
        </p>
      </div>
    );
  }

  if (!goal) {
    if (goalLoading) return null;
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <p className="text-center text-destructive">
          {GOAL_PURCHASE_PAGE_COPY.goalNotFoundMessage}
        </p>
      </div>
    );
  }

  const budgetLedger = ledgers.find((l) => l.id === fundedLedgerId);

  if (budgetLedger === undefined) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <p className="text-center text-destructive">
          {GOAL_PURCHASE_PAGE_COPY.ledgerNotFoundMessage}
        </p>
      </div>
    );
  }

  const ledgerName = budgetLedger.name;
  const { cashBalance: ledgerCashBalance } = calculateLedgerBalance({
    ledger: budgetLedger,
    transactions,
  });
  const monthlyAllocation = computeMonthlyDepositRate(inflows, referenceDate);
  const siblings = ledgerGoals.filter((g) => g.id !== goal.id && isGoalOpen(g));

  // A purchase adds an expense, and moving a goal transfers its funding, so
  // both change ledger balances in the Ledgers list. The list refreshes even
  // after a failure: a purchase whose rollback failed keeps its expense.
  const handlePurchase = async (data: PurchaseGoalInput): Promise<void> => {
    try {
      await purchaseGoal(uid, goal, data);
    } finally {
      void invalidateLedgers(queryClient, uid);
    }
  };
  // Reopening a single-purchase goal removes its purchase expense.
  const handleReopen = async () => {
    const cancelled = await reopenGoal(uid, goal);
    if (cancelled !== undefined) {
      void invalidateLedgers(queryClient, uid);
    }
    return cancelled;
  };
  const handleEditGoal = async (data: EditSavingsGoalInput): Promise<void> => {
    await editSavingsGoal(uid, goal, data);
    if (data.ledgerId !== goal.ledgerId) {
      void invalidateLedgers(queryClient, uid);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <GoalPurchaseView
        goal={goal}
        ledgerCashBalance={ledgerCashBalance}
        ledgerCashCap={budgetLedger.cashCap}
        ledgerName={ledgerName}
        ledgers={ledgers.map(({ id, name }) => ({ id, name }))}
        monthlyAllocation={monthlyAllocation}
        purchaseEntries={Object.fromEntries(
          transactions
            .filter((tx) => tx.goalId === goal.id)
            .map((tx) => [
              tx.id,
              {
                amount: tx.amount,
                date: tx.date,
                description: tx.description,
                notes: tx.notes,
              },
            ]),
        )}
        referenceDate={referenceDate}
        siblingGoals={siblings}
        onClose={() => closeGoal(uid, goal)}
        onDeletePurchase={async (transactionId) => {
          await deleteTransaction({ transactionId });
        }}
        onEditGoal={(_id, data) => handleEditGoal(data)}
        onEditPurchase={(id, data) => updateTransaction({ id, data })}
        onKindChange={(kind) => setGoalKind(uid, goal, kind)}
        onReopen={handleReopen}
        onSubmit={handlePurchase}
      />
    </div>
  );
}
