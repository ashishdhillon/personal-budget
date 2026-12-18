export const RECONCILE_INVESTMENT_INPUTS_VIEW_COPY = {
  alreadyInvestedLabel: "Already invested this month",
  emptyState: "No investment holdings yet. Add them on the Investments page.",
  heading: "Investment balances",
  holdingBalanceAriaLabel: (name: string) => `Current balance for ${name}`,
  unreadableState: "Your investment holdings couldn't be read.",
} as const;
