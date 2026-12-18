"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  type AnnuityPayment,
  firebaseToAnnuityPayment,
} from "@/lib/firebase/schema/annuity-payments";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";

const NO_PAYMENTS: AnnuityPayment[] = [];

export function useAnnuityPayments(uid: string, annuityId: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid && annuityId ? `users/${uid}/annuityPayments/${annuityId}` : undefined,
    (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            `annuityPayments/${annuityId}`,
            snapshot.val(),
            (id, entry) => firebaseToAnnuityPayment(id, annuityId, entry),
          )
        : NO_PAYMENTS,
  );

  return { payments: data ?? NO_PAYMENTS, isLoading, error };
}
