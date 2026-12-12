export const INVESTMENTS_VIEW_COPY = {
  loadFailed: "Couldn't load your investment figures. Refresh to try again.",
  noInvestmentAccounts:
    "No investment accounts are set up yet, so there is nothing to allocate.",
  noLedgers:
    "No ledgers yet. Ledgers decide how much of your savings should be invested.",
  title: "Investments",
  titleSummary: (invested: string, numLedgers: number) =>
    `${invested} invested across ${String(numLedgers)} ${numLedgers === 1 ? "ledger" : "ledgers"}`,
} as const;

export const POSTURE_CARD_COPY = {
  margin: "Margin",
  postureAggressive: "Aggressive",
  postureBalanced: "Balanced",
  postureConservative: "Conservative",
  title: "Posture",
} as const;

export const RECOMMENDATION_CARD_COPY = {
  buy: (amount: string) => `Buy ${amount}`,
  buysAndSells: (buys: string, sells: string) =>
    `Ledgers: buys ${buys} · sells ${sells}`,
  hold: "Nothing to buy or sell",
  notMarginAdjusted:
    "Not adjusted for margin until investment balances are entered on Reconcile.",
  sell: (amount: string) => `Sell ${amount}`,
  title: "Recommended this month",
} as const;

export const TARGET_ALLOCATION_COPY = {
  barLabel: (accountName: string) => `${accountName} target allocation`,
  noAccountsConfigured: "No investment accounts configured.",
  title: "Target allocation · must sum to 100%",
} as const;

export const HOLDING_SPLIT_COPY = {
  columnAccount: "Account",
  columnAmount: "Buy",
  needsBalances:
    "Enter your investment account balances on Reconcile to see how this month's buy splits across accounts.",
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
