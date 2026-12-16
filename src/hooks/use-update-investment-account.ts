"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { applyInvestmentsChange } from "@/hooks/apply-investments-change";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import { updateInvestmentAccount } from "@/services/investment-accounts";

/**
 * Updates a holding and shows the change on the Investments page.
 */
export function useUpdateInvestmentAccount(uid: string) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateOne = async (
    id: string,
    data: Partial<Omit<InvestmentAccount, "id">>,
  ): Promise<void> => {
    if (!uid) {
      throw new Error(
        "Cannot update investment account: user is not authenticated",
      );
    }
    setIsSubmitting(true);
    try {
      await updateInvestmentAccount(uid, id, data);
      applyInvestmentsChange(queryClient, uid, ({ accounts }) => ({
        accounts: accounts.map((account) =>
          account.id === id ? { ...account, ...data } : account,
        ),
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { updateOne, isSubmitting };
}
