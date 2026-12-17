export const RECONCILE_CARD_INPUTS_VIEW_COPY = {
  assumedTotalHint:
    "No total entered, so the statement balance is used. Enter the total if there are charges since the statement.",
  assumedTotalMarker: "est.",
  heading: "Credit cards",
  hint: "The statement balance counts toward Short-term. Anything above it counts toward Reserve, for the next bill. If the total balance is the lower one, some of the statement is already paid: only what you still owe counts toward Short-term, and nothing toward Reserve. A blank total counts as the statement balance.",
  statementBalanceAriaLabel: (name: string) => `Statement balance for ${name}`,
  statementBalanceLabel: "Statement balance",
  totalBalanceAriaLabel: (name: string) => `Total balance for ${name}`,
  totalBalanceLabel: "Total balance",
} as const;
