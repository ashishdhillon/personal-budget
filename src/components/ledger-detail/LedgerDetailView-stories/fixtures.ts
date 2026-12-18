import type { LedgerDetailViewProps } from "@/components/ledger-detail/LedgerDetailView";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

/** Mock data shared by the LedgerDetailView story files. */
export const mockLedger = {
  id: "ledger-1",
  name: "Everyday Spending",
  cashBalance: 3200,
  investmentBalance: 1800,
  cashCap: 5000,
  goalsCount: 2,
};

export const mockTransactions: BudgetLedgerTransaction[] = [
  {
    id: "tx-1",
    ledgerId: "ledger-1",
    date: "2026-05-01",
    description: "Groceries",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    amount: 120,
    type: BudgetLedgerTransactionType.Expense,
  },
  {
    id: "tx-2",
    ledgerId: "ledger-1",
    date: "2026-05-10",
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    amount: 3000,
    type: BudgetLedgerTransactionType.Deposit,
  },
];

const mockGoals: FundedSavingsGoal[] = [
  {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 10000,
    fundedAmount: 3200,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
  },
  {
    id: "goal-2",
    ledgerId: "ledger-1",
    name: "Vacation",
    targetAmount: 2000,
    fundedAmount: 500,
    owedAmount: 0,
    priority: 2,
    kind: "single",
    purchases: [],
    closedPeriods: [],
  },
];

export const ledgerDetailStoryArgs: LedgerDetailViewProps = {
  ledger: mockLedger,
  transactions: mockTransactions,
  savingsGoals: mockGoals,
  ledgerState: "ready",
  transactionsState: "ready",
  goalsState: "ready",
  onSaveLedger: () => Promise.resolve(),
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onAddExpense: () => {},
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onAddDeposit: () => {},
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onAddGoal: () => {},
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onDeleteTransaction: () => {},
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onEditTransaction: () => {},
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onDeleteGoal: () => {},
  onEditGoal: () => Promise.resolve(),
  onReorderGoal: () => Promise.resolve(),
};
