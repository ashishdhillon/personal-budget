export const GOAL_PURCHASE_PAGE_COPY = {
  errorMessage: "Failed to load goal. Please try again later.",
  ledgerNotFoundMessage: "The associated ledger could not be found.",
} as const;

export const GOAL_PURCHASE_VIEW_COPY = {
  breadcrumbParent: "Goals",
  headerPrefix: "Purchases",
  headerSummary: (ledgerName: string, targetAmount: string) =>
    `${ledgerName} · ${targetAmount} target`,
} as const;

export const GOAL_PURCHASE_SUMMARY_COPY = {
  emptyPurchases: "Nothing spent on this goal yet.",
  fundedBeyondCash: (cash: string) =>
    `More than the ledger's ${cash} in cash. Spending all of it now would draw on the ledger's investments, if it has any, and leave it overspent for whatever they can't cover.`,
  fundedLabel: "Currently funded",
  purchasesTitle: "Purchases so far",
  remainingTargetLabel: "Remaining target",
  spentLabel: "Spent so far",
  unlinkedPurchase: (day: string) => `${day} · Not in the ledger`,
} as const;

export const COMPLETE_GOAL_DIALOG_COPY = {
  cancelButton: "Keep open",
  confirmButton: "Mark done",
  description: (goalName: string) =>
    `${goalName} will be closed. Its purchases stay in the ledger, and no new expense is recorded.`,
  submitError: "Something went wrong. Please try again.",
  title: "Mark this goal done?",
  triggerButton: "Mark goal done",
} as const;

export const GOAL_PURCHASE_FORM_COPY = {
  amountError: "Please enter a valid amount greater than zero.",
  amountLabel: "Amount",
  amountPrefix: "$",
  cancelButton: "Cancel",
  dateError: "Please enter a valid date.",
  dateLabel: "Date purchased",
  expenseNote: (ledgerName: string) =>
    `Will record an expense in ${ledgerName}`,
  finalPurchaseHint: "The goal closes once this purchase is recorded.",
  finalPurchaseLabel: "This is the final purchase",
  notesLabel: "Notes",
  notesPlaceholder:
    "Details worth keeping, like a flight's booking reference or where the receipt is",
  partialPurchaseHint:
    "The goal stays open for more purchases. Mark it done when you're finished.",
  submitButton: "Record purchase",
  submitError: "Something went wrong. Please try again.",
  submitFinalButton: "Record and close goal",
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
