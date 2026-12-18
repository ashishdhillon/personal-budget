export const EDIT_SAVINGS_GOAL_DIALOG_COPY = {
  cancelButton: "Cancel",
  dialogTitle: "Edit Goal",
  editButton: "Edit",
  editGoalButton: "Edit goal",
  nameLabel: "Name",
  namePlaceholder: "e.g. Emergency Fund",
  nameRequired: "Name is required.",
  saveButton: "Save",
  submitError: "Failed to save. Please try again.",
  targetAmountInvalid: "Target amount must be a positive number.",
  targetAmountLabel: "Target Amount",
  targetAmountPlaceholder: "e.g. 5000",
  targetOutcome: {
    "excess-funding":
      "That's less than the goal's funding. The excess funding will be redistributed to the ledger's other open goals.",
    "spent-meets-target": (spent: string) =>
      `You've already spent ${spent} on this goal, which meets this target.`,
    "spent-past-target": (spent: string) =>
      `You've already spent ${spent} on this goal, which is more than this target.`,
  },
  unreadableLedgerError:
    "Nothing was saved. This goal can't move to another ledger while some of this ledger's records can't be read, because its funding would be wrong.",
} as const;

export const GOAL_LEDGER_FIELD_COPY = {
  label: "Ledger",
  lockedHint:
    "This goal has purchases, so it stays in this ledger with their expenses.",
  moveWarning:
    "The goal's funding moves with it, out of this ledger. It goes last in the new ledger's priorities.",
} as const;

export const SAVINGS_GOAL_LIST_COPY = {
  columnActions: "Actions",
  columnFunded: "Funded",
  columnName: "Goal",
  columnPriority: "#",
  columnProgress: "Progress",
  columnTarget: "Target",
  emptyStateMessage:
    "No savings goals yet. Create your first goal to get started.",
  moveDownButton: "Move down",
  moveUpButton: "Move up",
} as const;

export const SAVINGS_GOAL_LIST_ITEM_COPY = {
  deleteCancelButton: "Cancel",
  deleteConfirmButton: "Delete",
  deleteConfirmDescription:
    "This removes the savings goal. Its unspent funding goes to the ledger's other open goals from today, and its purchases stay in the ledger. This can't be undone.",
  deleteConfirmOwed: (amount: string) =>
    `This removes the savings goal, and its purchases stay in the ledger. It spent ${amount} ahead of its funding: later deposits make that up before they fund the other goals. This can't be undone.`,
  deleteConfirmTitle: "Delete savings goal?",
  deleteMenuLabel: "Delete",
  fundedLabel: "Funded",
  overflowMenuLabel: "More options",
  overspentLabel: "Overspent",
  owedLabel: "Spent ahead",
  reorderFailedToast:
    "Couldn't reorder the goals. One of them may have been closed, deleted or moved.",
} as const;
