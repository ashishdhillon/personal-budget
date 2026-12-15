export const CREATE_LEDGER_DIALOG_COPY = {
  cancelButton: "Cancel",
  createButton: "Creating…",
  nameLabel: "Name",
  namePlaceholder: "e.g. Everyday Spending",
  nameRequiredError: "Name is required.",
  submitButton: "Create Ledger",
  submitError: "Failed to create ledger. Please try again.",
  title: "New Ledger",
} as const;

export const EDIT_LEDGER_DIALOG_COPY = {
  cancelButton: "Cancel",
  cashCapInvalid: "Cash cap must be a positive number.",
  cashCapLabel: "Cash Cap (optional)",
  cashCapPlaceholder: "e.g. 1000",
  dialogTitle: "Edit Ledger",
  editButton: "Edit",
  nameLabel: "Name",
  namePlaceholder: "e.g. Everyday Spending",
  nameRequired: "Name is required.",
  saveButton: "Save",
  submitError: "Failed to save. Please try again.",
} as const;

export const LEDGER_LIST_ITEM_COPY = {
  activityAriaLabel: (amount: string, date: string) =>
    `Last activity ${amount} on ${date}`,
  activityNone: "—",
  activityNoneAriaLabel: "No activity",
  deleteCancelButton: "Cancel",
  deleteConfirmButton: "Delete",
  deleteConfirmDescription:
    "This will permanently delete this ledger and all its associated transactions and goals. This action cannot be undone.",
  deleteConfirmTitle: "Delete ledger?",
  deleteMenuLabel: "Delete",
  goalsNone: "—",
  overflowMenuLabel: "More options",
} as const;

export const LEDGER_LIST_MOBILE_ITEM_COPY = {
  cash: (amount: string) => `${amount} cash`,
  goals: (count: number) =>
    `${String(count)} ${count === 1 ? "goal" : "goals"}`,
  invested: (amount: string) => ` · ${amount} inv`,
} as const;

export const OVERSPENT_LABEL_COPY = {
  label: "Overspent",
} as const;

export const LEDGERS_PAGE_COPY = {
  capUsageBarLabel: (name: string) => `Cash cap usage for ${name}`,
  columnActivity: "Activity",
  columnCapUsage: "Cap usage",
  columnCash: "Cash",
  columnGoals: "Goals",
  columnInvestment: "Investment",
  columnLedger: "Ledger",
  columnTotal: "Total",
  emptyStateCreateButton: "Create a ledger",
  emptyStateDescription:
    "A ledger tracks the money you set aside for one purpose, like everyday spending or a vacation.",
  emptyStateMessage: "You don't have any ledgers yet.",
  headerSummary: (count: number, total: string) =>
    `${String(count)} active · ${total} total`,
  importButton: "Import",
  loadError: "Couldn't load your ledgers. Refresh the page to try again.",
  loadingMessage: "Loading ledgers…",
  mobileTotalLabel: "Total",
  newLedgerButton: "+ New ledger",
  noCashCapLabel: "no cash cap",
  title: "Ledgers",
} as const;
