export const RECONCILE_BALANCE_INPUTS_COPY = {
  accountBalanceAriaLabel: (name: string) => `Current balance for ${name}`,
  accountsSectionHeading: "Account balances",
  emptyState: "No account balances or expense amounts to enter.",
  estimatedHint:
    "No amount entered yet, so the expected amount is used. Enter the bill when it arrives.",
  estimatedMarker: "est.",
  expenseAmountAriaLabel: (name: string) => `Current amount for ${name}`,
  expensesSectionHeading: "Expense amounts",
} as const;
