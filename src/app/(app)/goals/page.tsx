"use client";

import { GoalsListView } from "@/components/goals";
import { useAllFundedSavingsGoals } from "@/hooks/use-all-funded-savings-goals";
import { useAuth } from "@/hooks/use-auth";
import { useLedgers } from "@/hooks/use-ledgers";

export default function GoalsPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const {
    goals,
    isLoading: goalsLoading,
    error: goalsError,
  } = useAllFundedSavingsGoals(uid);
  const { ledgers } = useLedgers(uid);

  if (authLoading || !user) {
    return null;
  }

  const ledgerNames = Object.fromEntries(
    ledgers.map((ledger) => [ledger.id, ledger.name]),
  );
  const ledgerCashCaps = Object.fromEntries(
    ledgers.flatMap((ledger) =>
      ledger.cashCap === undefined ? [] : [[ledger.id, ledger.cashCap]],
    ),
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <GoalsListView
        goals={goals}
        ledgerCashCaps={ledgerCashCaps}
        ledgerNames={ledgerNames}
        isLoading={goalsLoading}
        error={goalsError}
      />
    </div>
  );
}
