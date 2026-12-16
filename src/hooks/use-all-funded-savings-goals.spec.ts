import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";

const reads = vi.hoisted(() => ({
  goals: {},
  transactions: {},
}));

vi.mock("@/hooks/use-all-savings-goals", () => ({
  useAllSavingsGoals: () => reads.goals,
}));
vi.mock("@/hooks/use-all-transactions", () => ({
  useAllTransactions: () => reads.transactions,
}));

import { useAllFundedSavingsGoals } from "@/hooks/use-all-funded-savings-goals";

const ready = { isLoading: false, error: undefined };
function makeGoal(id: string, ledgerId: string) {
  return {
    id,
    ledgerId,
    name: id,
    targetAmount: 1000,
    priority: 1,
    kind: "multi",
    purchases: [],
    closedPeriods: [],
  };
}
function makeDeposit(ledgerId: string, amount: number) {
  return {
    id: `tx-${ledgerId}`,
    ledgerId,
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-01-05",
    amount,
    description: "Pay",
    createdAt: new Date("2026-01-05T12:00:00.000Z"),
    order: "V",
  };
}

afterEach(() => {
  cleanup();
});

describe("useAllFundedSavingsGoals", () => {
  it("funds each ledger's goals from that ledger's transactions", () => {
    reads.goals = {
      goals: [makeGoal("trip", "travel"), makeGoal("roof", "home")],
      ...ready,
    };
    reads.transactions = {
      transactions: [makeDeposit("travel", 250), makeDeposit("home", 400)],
      ...ready,
    };
    const { result } = renderHook(() => useAllFundedSavingsGoals("uid-1"));
    expect(
      result.current.goals.map((goal) => [goal.id, goal.fundedAmount]),
    ).toEqual([
      ["trip", 250],
      ["roof", 400],
    ]);
  });

  it("leaves deleted goals out", () => {
    reads.goals = {
      goals: [{ ...makeGoal("trip", "travel"), deletedAt: "2026-02-01" }],
      ...ready,
    };
    reads.transactions = { transactions: [], ...ready };
    const { result } = renderHook(() => useAllFundedSavingsGoals("uid-1"));
    expect(result.current.goals).toEqual([]);
  });
});
