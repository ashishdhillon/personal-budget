export const GOALS_LIST_COPY = {
  completedEmptyMessage:
    "No completed goals yet. A goal moves here once it closes.",
  completedTab: (count: number) => `Completed Goals (${String(count)})`,
  emptyStateMessage:
    "No savings goals yet. Add a goal inside any ledger to get started.",
  errorMessage: "Failed to load goals. Please try again later.",
  etaFunded: "Funded",
  etaPlaceholder: "—",
  fullyFundedCount: (count: number) => `${String(count)} fully funded`,
  goalCount: (count: number) =>
    count === 1 ? "1 goal" : `${String(count)} goals`,
  newGoalButton: "+ New goal",
  openTab: (count: number) => `Open Goals (${String(count)})`,
  sortByEta: "By ETA",
  sortByLedger: "By ledger",
  sortByPriority: "By priority",
  title: "Goals",
  zipfProgress: "—% weighted progress",
} as const;

export const GOAL_CARD_COPY = {
  closedLabel: (day: string) => `Closed ${day}`,
  closedSpentLabel: (spent: string, target: string) =>
    `${spent} spent of ${target} target`,
  eyebrowSeparator: "·",
  fullyFunded: "Fully funded",
  fullySpent: "All spent · close it",
  fundedLabel: (percent: number) => `${String(percent)}% funded`,
  ofTarget: (target: string) => `of ${target}`,
  priorityLabel: (n: number) => `P${String(n)}`,
  spentLabel: (spent: string, stillFunded: string) =>
    `${spent} spent · ${stillFunded} currently funded`,
  toGoLabel: (amount: string) => `${amount} to go`,
} as const;

export const GOAL_CASH_CAP_WARNING_COPY = {
  label: (cashCap: string) =>
    `This target is above the ledger's ${cashCap} cash reserve, so part of its funding is held in investments, and buying it will draw on them.`,
} as const;
