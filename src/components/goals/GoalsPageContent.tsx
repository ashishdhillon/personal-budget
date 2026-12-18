"use client";

import { useSearchParams } from "next/navigation";

import { GOALS_LEDGER_PARAM } from "@/components/goals/goals-href";
import { GoalsListView } from "@/components/goals/GoalsListView";
import { useAllFundedSavingsGoals } from "@/hooks/use-all-funded-savings-goals";
import { useAuth } from "@/hooks/use-auth";
import { useLedgers } from "@/hooks/use-ledgers";

/**
 * The Goals page: every goal, or one ledger's when its URL names one
 * (`goalsHref`). It reads the URL, so its page wraps it in Suspense.
 */
export function GoalsPageContent() {
  // `?ledger=<id>` shows one ledger's goals (#869); an empty one filters nothing.
  const ledgerParam = useSearchParams().get(GOALS_LEDGER_PARAM);
  const ledgerFilter =
    ledgerParam === null || ledgerParam === "" ? undefined : ledgerParam;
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
        ledgerFilter={ledgerFilter}
      />
    </div>
  );
}
