export const LEDGER_DETAIL_COPY = {
  addDepositButton: "+ Deposit",
  addExpenseButton: "+ Expense",
  breadcrumbParent: "Ledgers",
  headerCashCap: (cap: string) => `Cash cap ${cap}`,
  headerGoals: (count: number) =>
    `${String(count)} active ${count === 1 ? "goal" : "goals"}`,
  headerNoCashCap: "No cash cap",
  headerSummary: (cap: string, goals: string) => `${cap} · ${goals}`,
  loadError: "Couldn't load this ledger. Refresh the page to try again.",
  monthChange: (change: string) => `(${change})`,
  monthChangeHint: "Change this month",
  monthDepositsLabel: "Deposits",
  monthExpensesLabel: "Expenses",
  monthNetLabel: "Net",
  monthSectionTitle: "This month",
  nextStepsDepositButton: "Add a deposit",
  nextStepsDescription:
    "Add the money you have for it, record something you spent, or set a goal to save for.",
  nextStepsExpenseButton: "Add an expense",
  nextStepsGoalButton: "Add a goal",
  nextStepsTitle: "This ledger is empty",
  overspentNotice: (amount: string) =>
    `Overspent by ${amount}: this ledger has spent more than it holds.`,
  splitCashLabel: "Cash",
  splitInvestmentLabel: "Invested",
  splitSectionTitle: "Cash / Investment",
  totalSectionTitle: "Total balance",
  totalSubLabel: (cash: string, invested: string) =>
    `${cash} cash + ${invested} invested`,
} as const;

export const LEDGER_GOALS_SUMMARY_COPY = {
  addGoalButton: "+ Goal",
  seeAllLink: (count: number) => `See all ${String(count)} goals`,
  title: "Goals in this ledger",
} as const;

export const LEDGER_NOT_FOUND_COPY = {
  backLink: "Back to Ledgers",
  description:
    "This ledger doesn't exist. It may have been deleted, or the link may be out of date.",
  title: "Ledger not found",
} as const;
