export const RECONCILE_MISSING_INPUTS_VIEW_COPY = {
  accountsLabel: "Account balances",
  body: "Enter these values to see this month's recommendation.",
  cardsLabel: "Credit card balances",
  /** The same panel for a month that closed without a result: nothing to do now. */
  closed: {
    body: "These values weren't entered before the month ended.",
    heading: "Closed without a result",
    noAccounts: "There was no cash account when this month ended.",
    noHoldings:
      "Your ledgers held investment money, but no holdings were set up when this month ended.",
  },
  heading: "Missing inputs",
  holdingsLabel: "Investment balances",
  noAccounts: "Add a cash account on the Accounts page to start reconciling.",
  noHoldings:
    "Your ledgers hold investment money. Add your holdings on the Investments page to include them.",
  unreadableHolding:
    "Some of your investments couldn't be read, so this month's recommendation can't be worked out.",
} as const;
