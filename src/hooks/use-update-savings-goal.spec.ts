import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUpdateSavingsGoal } from "@/hooks/use-update-savings-goal";

const mockSwapSavingsGoalPriorities = vi.fn();
const mockEditSavingsGoal = vi.fn();

vi.mock("@/services/goal-edit", () => ({
  editSavingsGoal: (...args: unknown[]): Promise<void> =>
    mockEditSavingsGoal(...args) as Promise<void>,
}));

vi.mock("@/services/savings-goals", () => ({
  swapSavingsGoalPriorities: (...args: unknown[]): Promise<void> =>
    mockSwapSavingsGoalPriorities(...args) as Promise<void>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useUpdateSavingsGoal", () => {
  describe("editGoal", () => {
    it("saves through editSavingsGoal, in the goal's own ledger", async () => {
      mockEditSavingsGoal.mockResolvedValue(undefined);
      const { result } = renderHook(() =>
        useUpdateSavingsGoal("uid-1", "ledger-1"),
      );

      await act(async () => {
        await result.current.editGoal("goal-1", {
          name: "Vacation Fund",
          targetAmount: 3000,
        });
      });

      expect(mockEditSavingsGoal).toHaveBeenCalledWith(
        "uid-1",
        { id: "goal-1", ledgerId: "ledger-1" },
        { name: "Vacation Fund", targetAmount: 3000, ledgerId: "ledger-1" },
      );
    });

    it("rejects when editSavingsGoal rejects", async () => {
      mockEditSavingsGoal.mockRejectedValue(
        new Error("Savings goal goal-1 no longer exists"),
      );
      const { result } = renderHook(() =>
        useUpdateSavingsGoal("uid-1", "ledger-1"),
      );

      await expect(
        act(async () => {
          await result.current.editGoal("goal-1", {
            name: "X",
            targetAmount: 1,
          });
        }),
      ).rejects.toThrow("no longer exists");
    });

    it("sets isSubmitting to true during submission and false after", async () => {
      let resolve!: () => void;
      mockEditSavingsGoal.mockReturnValue(
        new Promise<void>((r) => {
          resolve = r;
        }),
      );

      const { result } = renderHook(() =>
        useUpdateSavingsGoal("uid-1", "ledger-1"),
      );

      let editPromise!: Promise<void>;
      act(() => {
        editPromise = result.current.editGoal("goal-1", {
          name: "Test",
          targetAmount: 1000,
        });
      });

      expect(result.current.isSubmitting).toBe(true);

      await act(async () => {
        resolve();
        await editPromise;
      });

      expect(result.current.isSubmitting).toBe(false);
    });

    it("throws and resets isSubmitting when uid is empty", async () => {
      const { result } = renderHook(() => useUpdateSavingsGoal("", "ledger-1"));

      await expect(
        act(async () => {
          await result.current.editGoal("goal-1", {
            name: "X",
            targetAmount: 1,
          });
        }),
      ).rejects.toThrow("Cannot update goal: missing uid or ledgerId");

      expect(result.current.isSubmitting).toBe(false);
    });
  });

  describe("reorderGoal", () => {
    it("swaps the two goals' priorities in one write", async () => {
      mockSwapSavingsGoalPriorities.mockResolvedValue(undefined);
      const { result } = renderHook(() =>
        useUpdateSavingsGoal("uid-1", "ledger-1"),
      );

      await act(async () => {
        await result.current.reorderGoal("goal-b", "goal-a");
      });

      expect(mockSwapSavingsGoalPriorities).toHaveBeenCalledExactlyOnceWith(
        "uid-1",
        "ledger-1",
        "goal-b",
        "goal-a",
      );
    });

    it("rejects when the swap is refused", async () => {
      mockSwapSavingsGoalPriorities.mockRejectedValue(new Error("refused"));
      const { result } = renderHook(() =>
        useUpdateSavingsGoal("uid-1", "ledger-1"),
      );

      await expect(
        act(async () => {
          await result.current.reorderGoal("goal-a", "goal-gone");
        }),
      ).rejects.toThrow("refused");
    });

    it("throws and resets isSubmitting when ledgerId is empty", async () => {
      const { result } = renderHook(() => useUpdateSavingsGoal("uid-1", ""));

      await expect(
        act(async () => {
          await result.current.reorderGoal("goal-a", "goal-b");
        }),
      ).rejects.toThrow("Cannot reorder goal: missing uid or ledgerId");

      expect(result.current.isSubmitting).toBe(false);
    });
  });
});
