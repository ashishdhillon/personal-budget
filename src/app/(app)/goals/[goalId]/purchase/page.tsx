"use client";

import { use, useMemo } from "react";

import { GoalPurchaseView } from "@/components/goal-purchase";
import { GOAL_PURCHASE_PAGE_COPY } from "@/components/goal-purchase/copy";
import { useAuth } from "@/hooks/use-auth";
import { useLedgers } from "@/hooks/use-ledgers";
import { useSavingsGoal } from "@/hooks/use-savings-goal";
import { useSavingsGoals } from "@/hooks/use-savings-goals";
import { useTransactions } from "@/hooks/use-transactions";
import { isGoalOpen } from "@/lib/firebase/schema/savings-goals";
import { computeMonthlyDepositRate } from "@/lib/goal-funding";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import { closeGoal, reopenGoal, setGoalKind } from "@/services/goal-lifecycle";
import { purchaseGoal } from "@/services/goal-purchase";

interface GoalPurchasePageProps {
  params: Promise<{ goalId: string }>;
}

export default function GoalPurchasePage({ params }: GoalPurchasePageProps) {
  const { goalId } = use(params);
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const {
    goal,
    isLoading: goalLoading,
    error: goalError,
  } = useSavingsGoal(uid, goalId);
  const { ledgers, isLoading: ledgersLoading } = useLedgers(uid);
  const ledgerId = goal?.ledgerId ?? "";
  const { savingsGoals: siblingGoals } = useSavingsGoals(uid, ledgerId);
  const { transactions, isLoading: transactionsLoading } = useTransactions(
    uid,
    ledgerId,
  );
  const referenceDate = useMemo(() => new Date(), []);

  if (
    authLoading ||
    goalLoading ||
    ledgersLoading ||
    transactionsLoading ||
    !user
  ) {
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
    return null;
  }

  const budgetLedger = ledgers.find((l) => l.id === goal.ledgerId);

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
    cashCap: budgetLedger.cashCap,
    transactions,
  });
  const monthlyAllocation = computeMonthlyDepositRate(
    transactions,
    referenceDate,
    budgetLedger.cashCap,
  );
  const siblings = siblingGoals.filter(
    (g) => g.id !== goal.id && isGoalOpen(g),
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <GoalPurchaseView
        goal={goal}
        ledgerCashBalance={ledgerCashBalance}
        ledgerName={ledgerName}
        monthlyAllocation={monthlyAllocation}
        purchaseEntries={Object.fromEntries(
          transactions
            .filter((tx) => tx.goalId === goal.id)
            .map((tx) => [
              tx.id,
              { description: tx.description, notes: tx.notes },
            ]),
        )}
        referenceDate={referenceDate}
        siblingGoals={siblings}
        onClose={() => closeGoal(uid, goal)}
        onKindChange={(kind) => setGoalKind(uid, goal, kind)}
        onReopen={() => reopenGoal(uid, goal)}
        onSubmit={(data) => purchaseGoal(uid, goal, data)}
      />
    </div>
  );
}
