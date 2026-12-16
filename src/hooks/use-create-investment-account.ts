"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { applyInvestmentsChange } from "@/hooks/apply-investments-change";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import { createInvestmentAccount } from "@/services/investment-accounts";

/** Adds a holding and shows the change on the Investments page. */
export function useCreateInvestmentAccount(uid: string) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createOne = async (
    data: Omit<InvestmentAccount, "id">,
  ): Promise<InvestmentAccount> => {
    if (!uid) {
      throw new Error(
        "Cannot create investment account: user is not authenticated",
      );
    }
    setIsSubmitting(true);
    try {
      const created = await createInvestmentAccount(uid, data);
      applyInvestmentsChange(queryClient, uid, ({ accounts }) => ({
        // A refetch already under way may have picked up the new holding.
        accounts: [
          ...accounts.filter((account) => account.id !== created.id),
          created,
        ],
      }));
      return created;
    } finally {
      setIsSubmitting(false);
    }
  };

  return { createOne, isSubmitting };
}
