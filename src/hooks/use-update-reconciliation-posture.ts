"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { applyInvestmentsChange } from "@/hooks/apply-investments-change";
import type { Posture } from "@/lib/firebase/schema/investments";
import { updateUserSettings } from "@/services/user-settings";

/**
 * Saves the posture and shows the change on the Investments page.
 */
export function useUpdateReconciliationPosture(uid: string) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setPosture = async (posture: Posture): Promise<void> => {
    if (!uid) {
      throw new Error("Cannot update posture: user is not authenticated");
    }
    setIsSubmitting(true);
    try {
      await updateUserSettings(uid, { reconciliationPosture: posture });
      applyInvestmentsChange(queryClient, uid, () => ({ posture }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { setPosture, isSubmitting };
}
