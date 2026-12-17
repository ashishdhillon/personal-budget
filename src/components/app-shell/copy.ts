export const APP_SHELL_COPY = {
  avatarFallback: "?",
  brand: "Budget",
  linkAccounts: "Accounts",
  linkAnnuities: "Annuities",
  linkExpenses: "Expenses",
  linkGoals: "Goals",
  linkInvest: "Invest",
  linkInvestments: "Investments",
  linkLedgers: "Ledgers",
  linkProfile: "Profile",
  linkReconcile: "Reconcile",
  menuButtonLabel: "Open navigation menu",
  mobileNavLabel: "Mobile navigation",
  moreLabel: "More",
  moreOverflowTitle: "More destinations",
  userMenuLabel: "Open user menu",
} as const;

export const UNREADABLE_RECORDS_COPY = {
  detail: "Nothing was changed or deleted, and the problem has been reported.",
  heading: (count: number) =>
    count === 1
      ? "1 record couldn't be read, so some of your data may be missing."
      : `${String(count)} records couldn't be read, so some of your data may be missing.`,
} as const;
