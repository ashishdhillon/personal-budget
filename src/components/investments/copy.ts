export const INVESTMENTS_VIEW_COPY = {
  loadFailed: "Couldn't load your investment figures. Refresh to try again.",
  noLedgers:
    "No ledgers yet. Ledgers decide how much of your savings should be invested.",
  refreshFailed:
    "Couldn't refresh your figures, so they may be out of date. Reload the page to try again.",
  title: "Investments",
  titleSummary: (invested: string, numLedgers: number) =>
    `${invested} invested across ${String(numLedgers)} ${numLedgers === 1 ? "ledger" : "ledgers"}`,
} as const;

export const POSTURE_CARD_COPY = {
  margin: "Margin",
  postureAggressive: "Aggressive",
  postureAggressiveDescription:
    "Keep as much invested as possible. Buy the full amount your ledgers call for, even if that leaves you short of cash. In a month they call for no buy, sell only as much as you need for cash, and never more than your investments are ahead of your ledgers by, counting this month's ledger activity.",
  postureBalanced: "Balanced",
  postureBalancedDescription:
    "Buy what your ledgers call for, but only up to your ledger balances, so a gain means a smaller buy. Sell only when your ledgers call for it, and less when your investments are behind.",
  postureConservative: "Conservative",
  postureConservativeDescription:
    "Buy what your ledgers call for, but only up to your ledger balances, so a gain means a smaller buy. Sell everything your investments are ahead by, counting this month's ledger activity, even if you don't need the cash, and never less than your ledgers call for.",
  saveError: "Failed to save your posture. Please try again.",
  title: "Posture",
} as const;

export const RECOMMENDATION_CARD_COPY = {
  buy: (amount: string) => `Buy ${amount}`,
  buysAndSells: (buys: string, sells: string) =>
    `Ledgers: buys ${buys} · sells ${sells}`,
  changed: {
    different:
      "This is from the month you saved. With your current setup and today's calculation, it would be different. Save the month again on Reconcile to update it.",
    incomplete:
      "This is from the month you saved. Your setup has changed since. Open Reconcile to see what it needs, then save the month again to update it.",
  },
  hold: "Nothing to buy or sell",
  notSaved:
    "Enter every value for this month on Reconcile and save it to see what to buy or sell.",
  sell: (amount: string) => `Sell ${amount}`,
  title: "Recommended this month",
  unknown: "Not known yet",
} as const;

export const TARGET_ALLOCATION_COPY = {
  addButton: "Add holding",
  barLabel: (holdingName: string) => `${holdingName} target allocation`,
  current: (percent: number, deviation: number) =>
    `Now ${String(percent)}% · ${
      deviation === 0
        ? "on target"
        : `${String(Math.abs(deviation))} pts ${deviation > 0 ? "over" : "under"} target`
    }`,
  currentBarLabel: (holdingName: string) => `${holdingName} current allocation`,
  currentOnly: (percent: number) => `Now ${String(percent)}%`,
  currentSource: (month: string) =>
    `Current shares come from the holding balances you saved on Reconcile for ${month}.`,
  currentSourcePartial: (month: string) =>
    `Current shares come from the holding balances you saved on Reconcile for ${month}. Not every holding has a balance for that month, so the shares cover only the ones that do and aren't compared with targets.`,
  deleteButton: "Delete",
  deleteLabel: (holdingName: string) => `Delete ${holdingName}`,
  editButton: "Edit",
  editLabel: (holdingName: string) => `Edit ${holdingName}`,
  noBalance: (month: string) => `No balance saved for ${month}`,
  noHoldings:
    "No holdings yet. A holding is something your invested money is in, such as a fund or a brokerage balance. Add your first one to set how your investments should be split.",
  targetLabel: (percent: number) => `Target ${String(percent)}%`,
  title: "Target allocation",
  titleWithCurrent: "Current vs target allocation",
  totalNotFull: (total: number) =>
    `Targets total ${String(total)}%. Adjust your holdings until they total 100%.`,
} as const;

export const HOLDING_SPLIT_COPY = {
  columnAmount: "Buy",
  columnHolding: "Holding",
  deletedHolding: "Deleted holding",
  noBuyThisMonth: "No buy to split this month.",
  noTargets: "Set your holdings' targets to see how this buy splits.",
  notSaved:
    "Enter every value for this month on Reconcile and save it to see how the buy splits across your holdings.",
  title: "This month's split",
} as const;

export const LEDGER_INVESTMENT_TABLE_COPY = {
  columnCash: "Cash",
  columnInvested: "Invested",
  columnLedger: "Ledger",
  columnNetBuySell: "Net buy / sell this month",
  title: "Per-ledger investment portion",
} as const;

export const MONTHLY_AGGREGATION_SUMMARY_COPY = {
  noLedgerData: "No ledger data available.",
} as const;
