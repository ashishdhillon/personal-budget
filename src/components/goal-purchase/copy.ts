export const GOAL_PURCHASE_PAGE_COPY = {
  errorMessage: "Failed to load goal. Please try again later.",
  ledgerNotFoundMessage: "The associated ledger could not be found.",
} as const;

export const GOAL_PURCHASE_VIEW_COPY = {
  breadcrumbParent: "Goals",
  headerPrefix: "Purchases",
  headerSummary: (ledgerName: string, targetAmount: string) =>
    `${ledgerName} · ${targetAmount} target`,
  kindError: "Couldn't change how this goal is paid for. Please try again.",
} as const;

export const GOAL_PURCHASE_SUMMARY_COPY = {
  emptyPurchases: "Nothing spent on this goal yet.",
  fundedBeyondCash: (cash: string) =>
    `More than the ledger's ${cash} in cash. Spending all of it now would draw on the ledger's investments, if it has any, and leave it overspent for whatever they can't cover.`,
  fundedLabel: "Currently funded",
  purchasesTitle: "Purchases so far",
  remainingTargetLabel: "Remaining target",
  spentLabel: "Spent so far",
} as const;

export const GOAL_PURCHASE_HISTORY_COPY = {
  deleteError: "The purchase couldn't be deleted. Please try again.",
} as const;

export const GOAL_PURCHASE_ROW_COPY = {
  deleteButtonLabel: (purchase: string) => `Delete purchase: ${purchase}`,
  editButtonLabel: (purchase: string) => `Edit purchase: ${purchase}`,
  unlinkedPurchase: (day: string) => `${day} · Not in the ledger`,
} as const;

export const CLOSE_GOAL_DIALOG_COPY = {
  cancelButton: "Keep open",
  confirmButton: "Close goal",
  description: (goalName: string) =>
    `${goalName} will close and move to Completed Goals. Its purchases stay in the ledger, and you can reopen it later.`,
  releasedFunding: (amount: string) =>
    `Its ${amount} of unspent funding is released to the ledger. The other open goals take what they need, by priority, and the rest stays as unassigned cash.`,
  submitError: "Something went wrong. Please try again.",
  title: "Close this goal?",
  triggerButton: "Close goal",
} as const;

export const CLOSED_GOAL_NOTICE_COPY = {
  closedOn: (day: string) => `Closed on ${day}.`,
  reopenButton: "Reopen goal",
  reopenHint:
    "Reopen it to record another purchase. It reopens funded only for what it spent.",
  submitError: "Something went wrong. Please try again.",
} as const;

export const GOAL_PURCHASE_FORM_COPY = {
  amountError: "Please enter a valid amount greater than zero.",
  amountLabel: "Amount",
  amountPrefix: "$",
  cancelButton: "Cancel",
  closesGoalHint:
    "This goal takes one purchase, so recording it closes the goal.",
  dateError: "Please enter a valid date.",
  dateLabel: "Date purchased",
  expenseNote: (ledgerName: string) =>
    `Will record an expense in ${ledgerName}`,
  notesLabel: "Notes",
  notesPlaceholder:
    "Details worth keeping, like a flight's booking reference or where the receipt is",
  submitButton: "Record purchase",
  submitClosingButton: "Record and close goal",
  submitError: "Something went wrong. Please try again.",
  summaryLabel: "Summary",
  summaryPlaceholder: "e.g. Flights to Lisbon",
  title: "Record a purchase",
} as const;

export const GOAL_PURCHASE_WARNING_COPY = {
  message: (cash: string) =>
    `Not enough cash for this purchase: this ledger has ${cash}. The rest draws on its investments, if it has any, and whatever they can't cover leaves it overspent until a deposit repays it.`,
} as const;

export const GOAL_SIBLING_PROJECTIONS_COPY = {
  columnGoal: "Goal",
  columnNewEta: "New ETA",
  columnPriorEta: "Was",
  etaPlaceholder: "—",
  footer:
    "Recalculated using current Zipf weights and the ledger's monthly allocation.",
  title: "Sibling Goals · Projected Funding Once This Goal Is Done",
} as const;
