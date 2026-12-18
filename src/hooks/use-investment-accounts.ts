"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
} from "@/lib/firebase/schema/investments";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";

const NO_ACCOUNTS: InvestmentAccount[] = [];

export function useInvestmentAccounts(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/investmentAccounts` : undefined,
    (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            "investmentAccounts",
            snapshot.val(),
            firebaseToInvestmentAccount,
          )
        : NO_ACCOUNTS,
  );

  return { accounts: data ?? NO_ACCOUNTS, isLoading, error };
}
