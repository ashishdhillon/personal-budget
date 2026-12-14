export const RECONCILE_FIXED_EXPENSE_VIEW_COPY = {
  editAriaLabel: (name: string) => `Edit ${name}`,
  editButton: "Edit",
  expenseNow: (amount: string) => `The expense is now ${amount}`,
  notSaved: "Not in the saved month",
  savedAs: (amount: string) => `The month was saved with ${amount}`,
} as const;
