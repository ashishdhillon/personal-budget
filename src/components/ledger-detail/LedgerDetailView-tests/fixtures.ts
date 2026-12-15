import { screen } from "@testing-library/react";
import { vi } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { SAVINGS_GOAL_LIST_COPY } from "@/components/savings-goals/copy";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import type { Ledger } from "@/lib/types";

import { LEDGER_DETAIL_COPY } from "../copy";

export function makeLedger(overrides: Partial<Ledger> = {}): Ledger {
  return {
    id: "ledger-1",
    name: "Test Ledger",
    cashBalance: 500,
    investmentBalance: 200,
    cashCap: 1000,
    goalsCount: 0,
    ...overrides,
  };
}

/** A ledger with neither a cash cap nor an investment balance. */
export function makeSimpleLedger(overrides: Partial<Ledger> = {}): Ledger {
  return makeLedger({ cashCap: undefined, investmentBalance: 0, ...overrides });
}

export function makeTransaction(): BudgetLedgerTransaction {
  return {
    id: "tx-1",
    ledgerId: "ledger-1",
    date: new Date(2026, 4, 10),
    description: "Paycheck",
    amount: 300,
    type: BudgetLedgerTransactionType.Deposit,
  };
}

export function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 5000,
    fundedAmount: 1000,
    priority: 1,
    kind: "single",
    purchases: [],
    ...overrides,
  };
}

export const baseProps = {
  transactions: [] as BudgetLedgerTransaction[],
  savingsGoals: [] as BudgetLedgerSavingsGoal[],
  ledgerState: "ready",
  transactionsState: "ready",
  goalsState: "ready",
  onSaveLedger: vi.fn().mockResolvedValue(undefined),
  onAddExpense: vi.fn(),
  onAddDeposit: vi.fn(),
  onAddGoal: vi.fn(),
  onDeleteTransaction: vi.fn(),
  onEditTransaction: vi.fn(),
  onDeleteGoal: vi.fn(),
  onEditGoal: vi.fn().mockResolvedValue(undefined),
  onReorderGoal: vi.fn().mockResolvedValue(undefined),
} as const;

export const nextSteps = () =>
  screen.queryByText(LEDGER_DETAIL_COPY.nextStepsTitle);
export const noTransactions = () =>
  screen.queryByText(LEDGER_TRANSACTION_LIST_COPY.emptyStateMessage);
export const noGoals = () =>
  screen.queryByText(SAVINGS_GOAL_LIST_COPY.emptyStateMessage);
