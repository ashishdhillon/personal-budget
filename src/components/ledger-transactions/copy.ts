export const LEDGER_TRANSACTION_LIST_COPY = {
  addDepositButton: "Add Deposit",
  addExpenseButton: "Add Expense",
  closedGoalLabel: "Goal purchase · goal closed",
  columnActions: "Actions",
  columnAmount: "Amount",
  columnBalance: "Balance",
  columnDate: "Date",
  columnDescription: "Description",
  columnType: "Type",
  deleteButtonLabel: "Delete transaction",
  deleteCancelButton: "Cancel",
  deleteClosedGoalPurchaseDescription:
    "This expense was a purchase for a goal that is now closed. This action cannot be undone.",
  deleteConfirmButton: "Delete",
  deleteConfirmDescription:
    "This transaction will be permanently deleted. This action cannot be undone.",
  deleteConfirmTitle: "Delete transaction?",
  deleteGoalPurchaseDescription: (goalName: string) =>
    `This expense is a purchase for the goal ${goalName}. Deleting it also removes the purchase from that goal. This action cannot be undone.`,
  editButtonLabel: "Edit transaction",
  emptyStateMessage:
    "No transactions yet. Record your first transaction to get started.",
  goalLinkLabel: (goalName: string) => `Goal: ${goalName}`,
  goalPurchaseLabel: "Goal purchase",
  title: "Transaction History",
  typeDeposit: "Deposit",
  typeExpense: "Expense",
} as const;
