export const EXPENSES_VIEW_COPY = {
  addExpenseButton: "Add expense",
  chargedTo: (cardName: string) => `Charged to ${cardName}`,
  chargedToUnknownCard: "Charged to a card",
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
  replacedTypeNote:
    "Some expenses still count toward Reserve or aren't set aside. If one stands in for a card's bill or unbilled charges, add the card on the Accounts page and delete the expense. If one is paid with a credit card, add the card, then edit the expense and choose it. Edit and save any others to count them toward Short-term.",
  tagline:
    "Predictable costs such as rent or a membership. Credit cards go on the Accounts page instead: if an expense stands in for a card's bill, add the card there and delete the expense.",
  title: "Recurring expenses",
} as const;
