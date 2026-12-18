import { screen } from "@testing-library/react";
import { vi } from "vitest";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import { SAVINGS_GOAL_LIST_COPY } from "@/components/savings-goals/copy";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import type { Ledger } from "@/lib/types";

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
    date: "2026-05-10",
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    amount: 300,
    type: BudgetLedgerTransactionType.Deposit,
  };
}

export function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 5000,
    fundedAmount: 1000,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

export const baseProps = {
  goalsState: "ready",
  ledgerState: "ready",
  onAddDeposit: vi.fn(),
  onAddExpense: vi.fn(),
  onAddGoal: vi.fn(),
  onDeleteGoal: vi.fn(),
  onDeleteTransaction: vi.fn(),
  onEditGoal: vi.fn().mockResolvedValue(undefined),
  onEditTransaction: vi.fn(),
  onReorderGoal: vi.fn().mockResolvedValue(undefined),
  onSaveLedger: vi.fn().mockResolvedValue(undefined),
  savingsGoals: [] as FundedSavingsGoal[],
  transactions: [] as BudgetLedgerTransaction[],
  transactionsState: "ready",
} as const;

export const nextSteps = () =>
  screen.queryByText(LEDGER_DETAIL_COPY.nextStepsTitle);
export const noTransactions = () =>
  screen.queryByText(LEDGER_TRANSACTION_LIST_COPY.emptyStateMessage);
export const noGoals = () =>
  screen.queryByText(SAVINGS_GOAL_LIST_COPY.emptyStateMessage);
