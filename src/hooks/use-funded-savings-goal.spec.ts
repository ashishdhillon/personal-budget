import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const reads = vi.hoisted(() => ({
  found: {},
  ledger: {},
}));

vi.mock("@/hooks/use-savings-goal", () => ({
  useSavingsGoal: () => reads.found,
}));
vi.mock("@/hooks/use-funded-savings-goals", () => ({
  useFundedSavingsGoals: () => reads.ledger,
}));

import { useFundedSavingsGoal } from "@/hooks/use-funded-savings-goal";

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

afterEach(() => {
  cleanup();
});

describe("useFundedSavingsGoal", () => {
  it("gives the goal with its ledger's funding", () => {
    reads.found = { goal, ...ready };
    reads.ledger = {
      savingsGoals: [{ ...goal, fundedAmount: 250 }],
      inflows: [],
      ...ready,
    };
    const { result } = renderHook(() =>
      useFundedSavingsGoal("uid-1", "goal-1"),
    );
    expect(result.current.goal?.fundedAmount).toBe(250);
  });

  it("gives the ledger's transactions", () => {
    const transactions = [{ id: "tx-1", amount: 250 }];
    reads.found = { goal, ...ready };
    reads.ledger = {
      savingsGoals: [{ ...goal, fundedAmount: 250 }],
      inflows: [],
      transactions,
      ...ready,
    };
    const { result } = renderHook(() =>
      useFundedSavingsGoal("uid-1", "goal-1"),
    );
    expect(result.current.transactions).toBe(transactions);
  });

  it("gives the goal's ledger as the one its figures come from", () => {
    reads.found = { goal, ...ready };
    reads.ledger = {
      savingsGoals: [{ ...goal, fundedAmount: 250 }],
      inflows: [],
      transactions: [],
      ...ready,
    };
    const { result } = renderHook(() =>
      useFundedSavingsGoal("uid-1", "goal-1"),
    );
    expect(result.current.fundedLedgerId).toBe("ledger-1");
  });

  it("is loading until the ledger's goals include it", () => {
    reads.found = { goal, ...ready };
    reads.ledger = { savingsGoals: [], inflows: [], ...ready };
    const { result } = renderHook(() =>
      useFundedSavingsGoal("uid-1", "goal-1"),
    );
    expect(result.current.isLoading).toBe(true);
  });

  it("reads a deleted goal as not found rather than loading", () => {
    reads.found = { goal: { ...goal, deletedAt: "2026-02-01" }, ...ready };
    reads.ledger = { savingsGoals: [], inflows: [], ...ready };
    const { result } = renderHook(() =>
      useFundedSavingsGoal("uid-1", "goal-1"),
    );
    expect([result.current.isLoading, result.current.goal]).toEqual([
      false,
      undefined,
    ]);
  });

  describe("while a moved goal's new ledger loads", () => {
    const moved = { ...goal, ledgerId: "ledger-2" };
    const oldTransactions = [{ id: "tx-1", amount: 250 }];

    function renderMoved() {
      reads.found = { goal, ...ready };
      reads.ledger = {
        savingsGoals: [{ ...goal, fundedAmount: 250 }],
        inflows: [],
        transactions: oldTransactions,
        ...ready,
      };
      const hook = renderHook(() => useFundedSavingsGoal("uid-1", "goal-1"));
      reads.found = { goal: moved, ...ready };
      reads.ledger = {
        savingsGoals: [],
        inflows: [],
        isLoading: true,
        error: undefined,
      };
      hook.rerender();
      return hook;
    }

    it("keeps giving the goal as last found", () => {
      const { result } = renderMoved();
      expect(result.current.goal?.fundedAmount).toBe(250);
    });

    it("gives the goal's live record, in its new ledger", () => {
      const { result } = renderMoved();
      expect(result.current.goal?.ledgerId).toBe("ledger-2");
    });

    it("keeps the old figures while the new ledger's transactions load", () => {
      const hook = renderMoved();
      reads.ledger = {
        savingsGoals: [{ ...moved, fundedAmount: 0 }],
        inflows: [],
        isLoading: true,
        error: undefined,
      };
      hook.rerender();
      expect(hook.result.current.goal?.fundedAmount).toBe(250);
    });

    it("stops holding the goal when asked for another one", () => {
      reads.found = { goal, ...ready };
      reads.ledger = {
        savingsGoals: [{ ...goal, fundedAmount: 250 }],
        inflows: [],
        ...ready,
      };
      const hook = renderHook(
        ({ goalId }) => useFundedSavingsGoal("uid-1", goalId),
        { initialProps: { goalId: "goal-1" } },
      );
      reads.found = { goal: { ...moved, id: "goal-2" }, ...ready };
      reads.ledger = {
        savingsGoals: [],
        inflows: [],
        isLoading: true,
        error: undefined,
      };
      hook.rerender({ goalId: "goal-2" });
      expect(hook.result.current.goal).toBeUndefined();
    });

    it("is loading", () => {
      const { result } = renderMoved();
      expect(result.current.isLoading).toBe(true);
    });

    it("gives the goal from its new ledger once it arrives", () => {
      const hook = renderMoved();
      reads.ledger = {
        savingsGoals: [{ ...moved, fundedAmount: 400 }],
        inflows: [],
        ...ready,
      };
      hook.rerender();
      expect(hook.result.current.goal?.fundedAmount).toBe(400);
    });

    it("keeps giving the old ledger's transactions", () => {
      const { result } = renderMoved();
      expect(result.current.transactions).toBe(oldTransactions);
    });

    it("gives the old ledger as the one its figures come from", () => {
      const { result } = renderMoved();
      expect(result.current.fundedLedgerId).toBe("ledger-1");
    });

    it("gives the new ledger's transactions once it arrives", () => {
      const hook = renderMoved();
      const newTransactions = [{ id: "tx-2", amount: 400 }];
      reads.ledger = {
        savingsGoals: [{ ...moved, fundedAmount: 400 }],
        inflows: [],
        transactions: newTransactions,
        ...ready,
      };
      hook.rerender();
      expect(hook.result.current.transactions).toBe(newTransactions);
    });

    it("gives the new ledger as the one its figures come from once it arrives", () => {
      const hook = renderMoved();
      reads.ledger = {
        savingsGoals: [{ ...moved, fundedAmount: 400 }],
        inflows: [],
        transactions: [],
        ...ready,
      };
      hook.rerender();
      expect(hook.result.current.fundedLedgerId).toBe("ledger-2");
    });

    it("stops giving the goal once it is deleted", () => {
      const hook = renderMoved();
      reads.found = { goal: { ...moved, deletedAt: "2026-02-01" }, ...ready };
      hook.rerender();
      expect(hook.result.current.goal).toBeUndefined();
    });
  });
});
