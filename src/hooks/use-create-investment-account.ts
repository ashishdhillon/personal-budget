"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import { createInvestmentAccount } from "@/services/investment-accounts";

import { applyInvestmentsChange } from "./apply-investments-change";

/**
 * Adds a holding and shows the change on the Investments page.
 *
 * The schema requires `currentPercent`, but nothing displays it and users
 * aren't asked for it, so a new holding stores 0 until #668 derives it from
 * reconciliation snapshots.
 */
export function useCreateInvestmentAccount(uid: string) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createOne = async (
    data: Omit<InvestmentAccount, "currentPercent" | "id">,
  ): Promise<InvestmentAccount> => {
    if (!uid) {
      throw new Error(
        "Cannot create investment account: user is not authenticated",
      );
    }
    setIsSubmitting(true);
    try {
      const created = await createInvestmentAccount(uid, {
        ...data,
        currentPercent: 0,
      });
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
