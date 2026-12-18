"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
} from "@/lib/firebase/schema/investments";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";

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
  const accounts = parseCollection(
    "investmentAccounts",
    value,
    firebaseToInvestmentAccount,
  );
  // A value that isn't a collection at all is unreadable too.
  const isCollection = typeof value === "object" && value !== null;
  return {
    accounts,
    hasUnreadable: !isCollection || accounts.length < Object.keys(value).length,
  };
}

export function useInvestmentAccounts(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/investmentAccounts` : undefined,
    (snapshot) =>
      snapshot.exists() ? readAccounts(snapshot.val()) : NOTHING_READ,
  );

  return { ...(data ?? NOTHING_READ), isLoading, error };
}
