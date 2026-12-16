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
});
