import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";

let nextId = 0;

export function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Goal",
    targetAmount: 10_000,
    priority: 1,
    kind: "multi",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

function makeTransaction(
  type: BudgetLedgerTransactionType,
  date: string,
  amount: number,
  overrides: Partial<BudgetLedgerTransaction>,
): BudgetLedgerTransaction {
  nextId += 1;
  return {
    id: `tx-${String(nextId)}`,
    ledgerId: "ledger-1",
    type,
    date,
    amount,
    description: "Test",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

export function makeDeposit(
  date: string,
  amount: number,
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return makeTransaction(
    BudgetLedgerTransactionType.Deposit,
    date,
    amount,
    overrides,
  );
}

export function makeExpense(
  date: string,
  amount: number,
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return makeTransaction(
    BudgetLedgerTransactionType.Expense,
    date,
    amount,
    overrides,
  );
}

/** An expense that bought `goalId` (`isGoalPurchase`). */
export function makeGoalPurchase(
  goalId: string,
  date: string,
  amount: number,
): BudgetLedgerTransaction {
  return makeExpense(date, amount, { goalId });
}
