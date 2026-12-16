"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { applyInvestmentsChange } from "@/hooks/apply-investments-change";
import { deleteInvestmentAccount } from "@/services/investment-accounts";

/**
 * Deletes a holding and shows the change on the Investments page.
 */
export function useDeleteInvestmentAccount(uid: string) {
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteOne = async (id: string): Promise<void> => {
    if (!uid) {
      throw new Error(
        "Cannot delete investment account: user is not authenticated",
      );
    }
    setIsDeleting(true);
    try {
      await deleteInvestmentAccount(uid, id);
      applyInvestmentsChange(queryClient, uid, ({ accounts }) => ({
        accounts: accounts.filter((account) => account.id !== id),
      }));
    } finally {
      setIsDeleting(false);
    }
  };

  return { deleteOne, isDeleting };
}
