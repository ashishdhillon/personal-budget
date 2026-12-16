"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import { Posture } from "@/lib/firebase/schema/investments";
import { firebaseToUserSettings } from "@/lib/firebase/schema/user-settings";

export function useReconciliationPosture(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/settings/reconciliationPosture` : undefined,
    (snapshot) =>
      firebaseToUserSettings({
        reconciliationPosture: (snapshot.val() as string | null) ?? undefined,
      }).reconciliationPosture,
  );

  return { posture: data ?? Posture.Balanced, isLoading, error };
}
