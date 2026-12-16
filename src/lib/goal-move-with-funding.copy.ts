export const GOAL_MOVE_COPY = {
  transferIn: (goalName: string) => `Funding for ${goalName}, moved here`,
  transferOut: (goalName: string) =>
    `Funding for ${goalName}, moved to another ledger`,
} as const;
