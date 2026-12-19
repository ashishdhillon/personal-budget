"use client";

import type { DashboardCardStatus } from "@/components/dashboard/DashboardCard";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { useAllFundedSavingsGoals } from "@/hooks/use-all-funded-savings-goals";
import { useAnnuities } from "@/hooks/use-annuities";
import { useAuth } from "@/hooks/use-auth";
import { useInvestmentsSummary } from "@/hooks/use-investments-summary";
import { useLedgers } from "@/hooks/use-ledgers";
import { useMonthStanding } from "@/hooks/use-month-standing";
import { useReconciliationAccounts } from "@/hooks/use-reconciliation-accounts";
import { useReconciliationExpenses } from "@/hooks/use-reconciliation-expenses";

function cardStatus(
  isLoading: boolean,
  hasError: boolean,
): DashboardCardStatus {
  return hasError ? "error" : isLoading ? "loading" : "ready";
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const accounts = useReconciliationAccounts(uid);
  const annuities = useAnnuities(uid);
  const expenses = useReconciliationExpenses(uid);
  const goals = useAllFundedSavingsGoals(uid);
  const investments = useInvestmentsSummary(uid);
  const ledgers = useLedgers(uid);
  const month = useMonthStanding(uid);

  if (authLoading || !user) return null;

  return (
    <DashboardView
      accounts={{
        accounts: accounts.reconciliationAccounts,
        status: cardStatus(accounts.isLoading, accounts.error !== undefined),
      }}
      annuities={{
        annuities: annuities.annuities,
        status: cardStatus(annuities.isLoading, annuities.error !== undefined),
      }}
      expenses={{
        count: expenses.reconciliationExpenses.length,
        status: cardStatus(expenses.isLoading, expenses.error !== undefined),
      }}
      goals={{
        goals: goals.goals,
        status: cardStatus(goals.isLoading, goals.error !== undefined),
      }}
      investments={{
        data: investments,
        isOutOfDate: investments.refreshFailed,
        status: cardStatus(investments.isLoading, investments.loadFailed),
      }}
      ledgers={{
        // A failed refetch keeps the last list, as on the Ledgers page.
        isOutOfDate: ledgers.error !== null,
        ledgers: ledgers.ledgers,
        status: cardStatus(
          ledgers.isLoading,
          ledgers.error !== null && ledgers.ledgers.length === 0,
        ),
      }}
      reconcile={{
        hasCashAccounts: month.hasCashAccounts,
        hasUnreadableHolding: month.hasUnreadableHolding,
        isLastUnavailable: month.isLastUnavailable,
        isOutOfDate: month.refreshFailed,
        lastClosed: month.lastClosed,
        lastMonth: month.lastMonth,
        outcome: month.outcome,
        status: cardStatus(month.isLoading, month.error !== undefined),
      }}
    />
  );
}
