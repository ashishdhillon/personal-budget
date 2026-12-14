export const EXPENSES_VIEW_COPY = {
  addExpenseButton: "Add expense",
  deleteAriaLabel: (name: string) => `Delete ${name}`,
  deleteButton: "Delete",
  editAriaLabel: (name: string) => `Edit ${name}`,
  editButton: "Edit",
  emptyState:
    "No recurring expenses yet. Add your first expense to get started.",
  expenseDetail: (typeLabel: string, typicalAmount: string) =>
    `${typeLabel} · ${typicalAmount}`,
  loadError: "Couldn't load your expenses. Refresh the page to try again.",
  loading: "Loading expenses…",
  title: "Recurring expenses",
} as const;
