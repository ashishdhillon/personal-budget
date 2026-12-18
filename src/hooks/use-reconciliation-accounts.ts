"use client";

import { useLiveBackedQuery } from "@/hooks/use-live-backed-query";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  firebaseToReconciliationAccount,
  type ReconciliationAccount,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { getReconciliationAccounts } from "@/services/reconciliation-accounts";

const NO_ACCOUNTS: ReconciliationAccount[] = [];

export function useReconciliationAccounts(uid: string) {
  const { data, isLoading, error } = useLiveBackedQuery({
    load: getReconciliationAccounts,
    parse: (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            "reconciliationAccounts",
            snapshot.val(),
            firebaseToReconciliationAccount,
          )
        : NO_ACCOUNTS,
    path: uid ? `users/${uid}/reconciliationAccounts` : undefined,
    queryKey: ["reconciliationAccounts", uid],
  });

  return { reconciliationAccounts: data ?? NO_ACCOUNTS, isLoading, error };
}
