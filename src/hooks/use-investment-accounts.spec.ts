import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInvestmentAccounts } from "@/hooks/use-investment-accounts";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

const mockUnsubscribe = vi.fn();
const mockOnValue = vi.fn();

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(() => ({ type: "mock-db" })),
  ref: vi.fn(() => ({ type: "mock-ref" })),
  onValue: (
    ...args: Parameters<typeof mockOnValue>
  ): ReturnType<typeof mockOnValue> => mockOnValue(...args),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

vi.mock("@/lib/firebase/unreadable-records", () => ({
  reportUnreadableRecord: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useInvestmentAccounts", () => {
  describe("empty guard", () => {
    it("does not subscribe when uid is empty", () => {
      renderHook(() => useInvestmentAccounts(""));
      expect(mockOnValue).not.toHaveBeenCalled();
    });

    it("returns an empty array when uid is empty", () => {
      const { result } = renderHook(() => useInvestmentAccounts(""));
      expect(result.current.accounts).toEqual([]);
    });
  });

  describe("subscription", () => {
    it("returns empty array when snapshot has no data", async () => {
      mockOnValue.mockImplementation(
        (_ref: unknown, callback: (snap: unknown) => void) => {
          callback({ exists: () => false });
          return mockUnsubscribe;
        },
      );

      const { result } = renderHook(() => useInvestmentAccounts("uid-1"));

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.accounts).toEqual([]);
    });

    it("maps snapshot data to InvestmentAccount objects keyed by id", async () => {
      mockOnValue.mockImplementation(
        (_ref: unknown, callback: (snap: unknown) => void) => {
          callback({
            exists: () => true,
            val: () => ({
              "acct-1": {
                name: "Rearguard Brokerage",
                targetPercent: 60,
              },
            }),
          });
          return mockUnsubscribe;
        },
      );

      const { result } = renderHook(() => useInvestmentAccounts("uid-1"));

      await waitFor(() => {
        expect(result.current.accounts).toHaveLength(1);
      });

      expect(result.current.accounts[0]).toEqual({
        id: "acct-1",
        name: "Rearguard Brokerage",
        targetPercent: 60,
      });
    });

    describe("with an unreadable account", () => {
      beforeEach(() => {
        mockOnValue.mockImplementation(
          (_ref: unknown, callback: (snap: unknown) => void) => {
            callback({
              exists: () => true,
              val: () => ({
                "acct-1": { name: "Rearguard Brokerage", targetPercent: 60 },
                "acct-2": { name: "Broken", targetPercent: "40" },
              }),
            });
            return mockUnsubscribe;
          },
        );
      });

      it("keeps the other accounts", () => {
        const { result } = renderHook(() => useInvestmentAccounts("uid-1"));
        expect(result.current.accounts.map((a) => a.id)).toEqual(["acct-1"]);
      });

      it("says one is missing", () => {
        const { result } = renderHook(() => useInvestmentAccounts("uid-1"));
        expect(result.current.hasUnreadable).toBe(true);
      });

      it("reports it", () => {
        renderHook(() => useInvestmentAccounts("uid-1"));
        expect(reportUnreadableRecord).toHaveBeenCalledWith(
          "acct-2",
          expect.any(Error),
        );
      });
    });

    it("says accounts are missing when the stored value isn't a collection", () => {
      mockOnValue.mockImplementation(
        (_ref: unknown, callback: (snap: unknown) => void) => {
          callback({ exists: () => true, val: () => 5 });
          return mockUnsubscribe;
        },
      );
      const { result } = renderHook(() => useInvestmentAccounts("uid-1"));
      expect(result.current.hasUnreadable).toBe(true);
    });

    it("unsubscribes on unmount", () => {
      mockOnValue.mockReturnValue(mockUnsubscribe);
      const { unmount } = renderHook(() => useInvestmentAccounts("uid-1"));
      unmount();
      expect(mockUnsubscribe).toHaveBeenCalled();
    });

    it("sets error when onValue calls the error callback", async () => {
      mockOnValue.mockImplementation(
        (_ref: unknown, _cb: unknown, errCb: (err: Error) => void) => {
          errCb(new Error("permission denied"));
          return mockUnsubscribe;
        },
      );

      const { result } = renderHook(() => useInvestmentAccounts("uid-1"));

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.error!.message).toBe("permission denied");
    });
  });
});
