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
    "Always buy the full amount, but sell less when your investments are behind your ledgers.",
  postureBalanced: "Balanced",
  postureBalancedDescription:
    "Buy less when your investments are ahead of your ledgers, and sell less when they are behind.",
  postureConservative: "Conservative",
  postureConservativeDescription:
    "Buy less when your investments are ahead of your ledgers, but always sell the full amount.",
  saveError: "Failed to save your posture. Please try again.",
  title: "Posture",
} as const;

export const RECOMMENDATION_CARD_COPY = {
  buy: (amount: string) => `Buy ${amount}`,
  buysAndSells: (buys: string, sells: string) =>
    `Ledgers: buys ${buys} · sells ${sells}`,
  hold: "Nothing to buy or sell",
  notMarginAdjusted:
    "Not adjusted for margin until your holdings' balances are entered on Reconcile.",
  sell: (amount: string) => `Sell ${amount}`,
  title: "Recommended this month",
} as const;

export const TARGET_ALLOCATION_COPY = {
  addButton: "Add holding",
  barLabel: (holdingName: string) => `${holdingName} target allocation`,
  deleteButton: "Delete",
  deleteLabel: (holdingName: string) => `Delete ${holdingName}`,
  editButton: "Edit",
  editLabel: (holdingName: string) => `Edit ${holdingName}`,
  noHoldings:
    "No holdings yet. A holding is something your invested money is in, such as a fund or a brokerage balance. Add your first one to set how your investments should be split.",
  title: "Target allocation",
  totalNotFull: (total: number) =>
    `Targets total ${String(total)}%. Adjust your holdings until they total 100%.`,
} as const;

export const HOLDING_SPLIT_COPY = {
  columnAmount: "Buy",
  columnHolding: "Holding",
  needsBalances:
    "Enter your holdings' balances on Reconcile to see how this month's buy splits across them.",
  noBuyThisMonth: "No buy to split this month.",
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
