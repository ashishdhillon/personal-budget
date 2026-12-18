export const GOALS_LIST_COPY = {
  completedEmptyMessage:
    "No completed goals yet. A goal moves here once it closes.",
  completedTab: (count: number) => `Completed Goals (${String(count)})`,
  emptyStateMessage:
    "No savings goals yet. Add a goal inside any ledger to get started.",
  errorMessage: "Failed to load goals. Please try again later.",
  etaFunded: "Funded",
  etaOverspent: "Overspent",
  etaOwed: "Spent ahead",
  etaPlaceholder: "—",
  filterClearLink: "Show all goals",
  filterEmptyMessage: "No open goals in this ledger.",
  filterNotice: (ledgerName: string) => `Showing goals in ${ledgerName}`,
  filterNoticeUnnamed: "Showing one ledger's goals",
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
  fullySpent: "Funding target reached",
  fundedLabel: (percent: number) => `${String(percent)}% funded`,
  ofTarget: (target: string) => `of ${target}`,
  overTargetLabel: (amount: string) => `Over target by ${amount}`,
  priorityLabel: (n: number) => `P${String(n)}`,
  spentAheadLabel: (amount: string) => `${amount} spent ahead of funding`,
  spentAheadToGoLabel: (ahead: string, toGo: string) =>
    `${ahead} spent ahead of funding · ${toGo} to go`,
  spentLabel: (spent: string, stillFunded: string) =>
    `${spent} spent · ${stillFunded} currently funded`,
  toGoLabel: (amount: string) => `${amount} to go`,
} as const;

export const GOAL_BAR_COPY = {
  funded: (amount: string) => `${amount} funded`,
  legend:
    "Blue is funded, grey is spent ahead of its funding up to the target, red is spent ahead of its funding past the target, and the empty track is still to fund.",
  overTarget: (amount: string) => `over target by ${amount}`,
  owed: (amount: string) => `${amount} spent ahead of funding`,
  owedPastTarget: (amount: string) =>
    `${amount} more spent ahead of funding past the target`,
  unfunded: (amount: string) => `${amount} still to fund`,
} as const;

export const GOAL_OWED_COPY = {
  hint: `More was spent than has been earmarked for this goal so far. Later deposits fill its funding at its own priority, even once it is closed, so goals below it may wait for cash. ${GOAL_BAR_COPY.legend}`,
} as const;

export const GOAL_OVERSPENT_BAR_COPY = {
  hint: `The bar runs to what was spent, past the target. ${GOAL_BAR_COPY.legend}`,
} as const;

export const GOAL_CASH_CAP_WARNING_COPY = {
  label: (cashCap: string) =>
    `This target is above the ledger's ${cashCap} cash reserve, so part of its funding is held in investments, and buying it will draw on them.`,
} as const;
