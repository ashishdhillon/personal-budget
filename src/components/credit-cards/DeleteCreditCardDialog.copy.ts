export const DELETE_CREDIT_CARD_DIALOG_COPY = {
  cancelButton: "Cancel",
  chargedExpenses: (count: number) =>
    count === 1
      ? "This expense is charged to it and will count toward Short-term instead:"
      : "These expenses are charged to it and will count toward Short-term instead:",
  confirmButton: "Delete",
  deleteError: "Failed to delete credit card. Please try again.",
  deletingButton: "Deleting…",
  expensesUnavailable:
    "Any expenses charged to it will count toward Short-term instead.",
  message: (name: string) =>
    `Are you sure you want to delete "${name}"? This action cannot be undone.`,
  title: "Delete credit card",
} as const;
