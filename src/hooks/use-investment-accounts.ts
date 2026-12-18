"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
} from "@/lib/firebase/schema/investments";
import { readCollection } from "@/lib/firebase/schema/parse-collection";

interface InvestmentAccountsRead {
  accounts: InvestmentAccount[];
  /** Some stored accounts couldn't be read, so `accounts` leaves them out. */
  hasUnreadable: boolean;
}

const NOTHING_READ: InvestmentAccountsRead = {
  accounts: [],
  hasUnreadable: false,
};

function readAccounts(value: unknown): InvestmentAccountsRead {
  const { hasUnreadable, records } = readCollection(
    "investmentAccounts",
    value,
    firebaseToInvestmentAccount,
  );
  return { accounts: records, hasUnreadable };
}

export function useInvestmentAccounts(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/investmentAccounts` : undefined,
    (snapshot) =>
      snapshot.exists() ? readAccounts(snapshot.val()) : NOTHING_READ,
  );

  return { ...(data ?? NOTHING_READ), isLoading, error };
}
