"use client";

import { useState } from "react";

import { editSavingsGoal } from "@/services/goal-edit";
import { swapSavingsGoalPriorities } from "@/services/savings-goals";

export function useUpdateSavingsGoal(uid: string, ledgerId: string) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Saves a goal's name and target in place, as the goal page does
   * (`editSavingsGoal`): refused if the goal was deleted or moved meanwhile.
   */
  const editGoal = async (
    id: string,
    data: { name: string; targetAmount: number },
  ): Promise<void> => {
    if (!uid || !ledgerId) {
      throw new Error("Cannot update goal: missing uid or ledgerId");
    }
    setIsSubmitting(true);
    try {
      await editSavingsGoal(uid, { id, ledgerId }, { ...data, ledgerId });
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Swaps two goals' priorities in one write (`swapSavingsGoalPriorities`):
   * refused if either was closed, deleted or moved meanwhile.
   */
  const reorderGoal = async (
    goalId: string,
    swapWithId: string,
  ): Promise<void> => {
    if (!uid || !ledgerId) {
      throw new Error("Cannot reorder goal: missing uid or ledgerId");
    }
    setIsSubmitting(true);
    try {
      await swapSavingsGoalPriorities(uid, ledgerId, goalId, swapWithId);
    } finally {
      setIsSubmitting(false);
    }
  };

  return { editGoal, reorderGoal, isSubmitting };
}
