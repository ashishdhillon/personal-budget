import { vi } from "vitest";

import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

export function makeAccount(
  overrides: Partial<ReconciliationAccount> = {},
): ReconciliationAccount {
  return {
    id: "account-1",
    name: "Pursue Checking",
    tier: ReconciliationAccountTier.ShortTerm,
    ...overrides,
  };
}

export function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "expense-1",
    name: "Electric bill",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 120,
    ...overrides,
  };
}

export const baseProps = {
  accounts: [],
  expenses: [],
  accountBalances: {},
  expenseAmounts: {},
  onAccountBalanceChange: vi.fn(),
  onEditExpense: vi.fn(),
  onExpenseAmountChange: vi.fn(),
};
