import {
  type FundedSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";

export interface OpenGoalsSummary {
  /** Open goals funded in full. An overspent goal isn't counted as funded. */
  fullyFunded: number;
  openGoals: FundedSavingsGoal[];
}

/** The open goals, and how many of them are fully funded. */
export function summarizeOpenGoals(
  goals: FundedSavingsGoal[],
): OpenGoalsSummary {
  const openGoals = goals.filter(isGoalOpen);
  return {
    fullyFunded: openGoals.filter(
      (goal) => computeGoalProgress(goal).standing === "funded",
    ).length,
    openGoals,
  };
}
