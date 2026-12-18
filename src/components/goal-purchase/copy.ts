export const GOAL_PURCHASE_PAGE_COPY = {
  errorMessage: "Failed to load goal. Please try again later.",
  goalNotFoundMessage: "This goal could not be found.",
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
  overTargetLabel: "Over target",
  owedLabel: "Spent ahead of funding",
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
  owedFunding: (amount: string) =>
    `It spent ${amount} ahead of its funding. After it closes, later deposits keep funding it at its priority until that is made up.`,
  releasedFunding: (amount: string) =>
    `Its ${amount} of unspent funding is released to the ledger. The other open goals take what they need, by priority, and the rest stays as unassigned cash.`,
  submitError: "Something went wrong. Please try again.",
  title: "Close this goal?",
  triggerButton: "Close goal",
} as const;

export const CLOSED_GOAL_NOTICE_COPY = {
  closedOn: (day: string) => `Closed on ${day}.`,
  reopenButton: "Reopen goal",
  reopenCancelsPurchaseHint:
    "Reopen it to change its purchase: reopening takes the purchase out of the ledger so you can record it again.",
  reopenHint:
    "Reopen it to record another purchase. It reopens funded only for what it spent, or less if it spent ahead of its funding.",
  submitError: "Something went wrong. Please try again.",
} as const;

export const REOPEN_GOAL_DIALOG_COPY = {
  cancelButton: "Keep closed",
  confirmButton: "Reopen and remove purchase",
  description: (amount: string) =>
    `Reopening removes its ${amount} purchase, and that expense, from the ledger, as if it had never been bought. The goal gets back the funding it had for it.`,
  draftNote:
    "The purchase's amount, date, summary and notes fill in the purchase form, ready to record again. They're kept only on this page: leave without recording it and they're gone.",
  submitError: "Something went wrong. Please try again.",
  title: "Reopen this goal?",
  triggerButton: "Reopen goal",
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
    `Not enough cash for this purchase: this ledger has ${cash}. The rest draws on its investments, if it has any, and whatever they can't cover takes the ledger below zero until deposits bring it back.`,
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
