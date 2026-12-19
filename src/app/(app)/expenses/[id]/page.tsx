"use client";

import { useParams } from "next/navigation";

import { ExpenseDetailView } from "@/components/expenses/ExpenseDetailView";
import { useAuth } from "@/hooks/use-auth";
import { useCreditCards } from "@/hooks/use-credit-cards";
import { useExpenseHistory } from "@/hooks/use-expense-history";
import { useReconciliationExpenses } from "@/hooks/use-reconciliation-expenses";
import { unlinkMissingCards } from "@/lib/credit-cards/available-cards";

export default function ExpenseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const { reconciliationExpenses, isLoading, error } =
    useReconciliationExpenses(uid);
  const { loadedCards } = useCreditCards(uid, reconciliationExpenses);
  const expense = unlinkMissingCards(reconciliationExpenses, loadedCards).find(
    (candidate) => candidate.id === id,
  );
  const { hasError: hasHistoryError, history } = useExpenseHistory(
    uid,
    expense?.id,
  );

  if (authLoading || !user) return null;

  return (
    <ExpenseDetailView
      cards={loadedCards}
      expense={expense}
      hasError={error !== undefined}
      hasHistoryError={hasHistoryError}
      history={history}
      isLoading={isLoading}
    />
  );
}
