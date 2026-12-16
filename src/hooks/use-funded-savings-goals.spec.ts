import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

const reads = vi.hoisted(() => ({
  goals: {},
  transactions: {},
}));

vi.mock("@/hooks/use-savings-goals", () => ({
  useSavingsGoals: () => reads.goals,
}));
vi.mock("@/hooks/use-transactions", () => ({
  useTransactions: () => reads.transactions,
}));

import { useFundedSavingsGoals } from "@/hooks/use-funded-savings-goals";

const ready = { isLoading: false, error: undefined };
const goal = {
  id: "goal-1",
  ledgerId: "ledger-1",
  name: "Trip",
  targetAmount: 1000,
  priority: 1,
  kind: "multi",
  purchases: [],
  closedPeriods: [],
};
const deposit = {
  id: "tx-1",
  ledgerId: "ledger-1",
  type: BudgetLedgerTransactionType.Deposit,
  date: "2026-01-05",
  amount: 250,
  description: "Pay",
  createdAt: new Date("2026-01-05T12:00:00.000Z"),
  order: "V",
};

afterEach(() => {
  cleanup();
});

describe("useFundedSavingsGoals", () => {
  it("derives each goal's funding from the ledger's transactions", () => {
    reads.goals = { savingsGoals: [goal], ...ready };
    reads.transactions = { transactions: [deposit], ...ready };
    const { result } = renderHook(() =>
      useFundedSavingsGoals("uid-1", "ledger-1"),
    );
    expect(result.current.savingsGoals[0]?.fundedAmount).toBe(250);
  });

  it("is loading while the transactions are", () => {
    reads.goals = { savingsGoals: [goal], ...ready };
    reads.transactions = { transactions: [], ...ready, isLoading: true };
    const { result } = renderHook(() =>
      useFundedSavingsGoals("uid-1", "ledger-1"),
    );
    expect(result.current.isLoading).toBe(true);
  });

  it("reports an error reading the transactions", () => {
    const error = new Error("denied");
    reads.goals = { savingsGoals: [goal], ...ready };
    reads.transactions = { transactions: [], isLoading: false, error };
    const { result } = renderHook(() =>
      useFundedSavingsGoals("uid-1", "ledger-1"),
    );
    expect(result.current.error).toBe(error);
  });
});
