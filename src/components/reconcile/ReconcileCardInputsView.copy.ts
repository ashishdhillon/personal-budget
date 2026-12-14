export const RECONCILE_CARD_INPUTS_VIEW_COPY = {
  heading: "Credit cards",
  hint: "The statement balance counts toward Short-term. Anything above it counts toward Reserve, for the next bill.",
  statementBalanceAriaLabel: (name: string) => `Statement balance for ${name}`,
  statementBalanceLabel: "Statement balance",
  totalBalanceAriaLabel: (name: string) => `Total balance for ${name}`,
  totalBalanceLabel: "Total balance",
} as const;
