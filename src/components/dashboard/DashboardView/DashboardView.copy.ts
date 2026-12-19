export const DASHBOARD_VIEW_COPY = {
  annuitiesActive: (count: number) => `${String(count)} active`,
  annuitiesMonthly: (total: string) => `${total} / month`,
  balancesToEnter: (count: number) =>
    `${String(count)} ${count === 1 ? "balance" : "balances"} to enter`,
  cashGap: (amount: string) => `${amount} cash gap`,
  closedWithoutResult: (month: string) => `${month} closed without a result`,
  expenseCount: (count: number) => `${String(count)} recurring`,
  lastResult: {
    cashGap: (month: string, amount: string) =>
      `${month} closed with a ${amount} cash gap`,
    none: (month: string) => `${month} closed with nothing to buy or sell`,
    toInvest: (month: string, amount: string) =>
      `${month} closed with ${amount} to invest`,
    toSell: (month: string, amount: string) =>
      `${month} closed with ${amount} to sell`,
  },
  lastUnavailable: (month: string) => `${month} couldn't be shown`,
  ledgersActive: (count: number) => `${String(count)} active`,
  noAccounts: "No accounts yet",
  noAnnuities: "No annuities yet",
  noExpenses: "No recurring expenses yet",
  noLedgers: "No ledgers yet",
  noOpenGoals: "No open goals",
  sharesFrom: (month: string) => `Holdings as of ${month}`,
  title: "Dashboard",
  unallocatedCash: (amount: string) => `${amount} unallocated`,
  unreadableHolding: "Some investments couldn't be read",
} as const;
