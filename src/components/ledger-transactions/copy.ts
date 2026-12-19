export const LEDGER_TRANSACTION_LIST_COPY = {
  addDepositButton: "Add Deposit",
  addExpenseButton: "Add Expense",
  cashCapChanged: (cashCap: string) => `Cash cap changed to ${cashCap}`,
  cashCapChangeSeparator: "·",
  cashCapRemoved: "Cash cap removed",
  cashCapSet: (cashCap: string) => `Cash cap set to ${cashCap}`,
  columnActions: "Actions",
  columnAmount: "Amount",
  columnBalance: "Balance",
  columnDate: "Date",
  columnDescription: "Description",
  columnType: "Type",
  deleteButtonLabel: "Delete transaction",
  deleteCancelButton: "Cancel",
  deleteClosedMultiGoalPurchaseDescription: (goalName: string) =>
    `This expense is a purchase for the completed goal ${goalName}. Deleting it also removes the purchase from that goal. Keep the goal completed with its other purchases, or reopen it to save toward it again. This action cannot be undone.`,
  deleteClosedSingleGoalPurchaseDescription: (goalName: string) =>
    `This expense is the purchase that completed the goal ${goalName}. Reopen the goal to save toward it again, or delete the goal along with the expense. This action cannot be undone.`,
  deleteConfirmButton: "Delete",
  deleteConfirmDescription:
    "This transaction will be permanently deleted. This action cannot be undone.",
  deleteConfirmTitle: "Delete transaction?",
  deleteDeletedGoalPurchaseDescription:
    "This expense was a purchase for a goal that has since been deleted. This action cannot be undone.",
  deletedGoalLabel: "Goal purchase · goal deleted",
  deleteGoalButton: "Delete goal",
  deleteGoalPurchaseDescription: (goalName: string) =>
    `This expense is a purchase for the goal ${goalName}. Deleting it also removes the purchase from that goal. This action cannot be undone.`,
  deleteKeepGoalClosedButton: "Keep goal completed",
  deleteReopenGoalButton: "Reopen goal",
  editButtonLabel: "Edit transaction",
  emptyStateMessage:
    "No transactions yet. Record your first transaction to get started.",
  goalLinkLabel: (goalName: string) => `Goal: ${goalName}`,
  goalPurchaseLabel: "Goal purchase",
  goalTransferLabel: "Goal funding moved between ledgers",
  showEarlierMonthsButton: "Show earlier months",
  title: "Transaction History",
  typeDeposit: "Deposit",
  typeExpense: "Expense",
} as const;
