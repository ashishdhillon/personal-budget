import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReconciliationAccounts } from "@/hooks/use-reconciliation-accounts";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { getReconciliationAccounts } from "@/services/reconciliation-accounts";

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

const mockLoad = vi.fn<typeof getReconciliationAccounts>();

// The static endpoint never answers by default, so most specs exercise the live layer.
vi.mock("@/services/reconciliation-accounts", () => ({
  getReconciliationAccounts: () => mockLoad(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    // The hook retries once; no delay keeps the error specs fast.
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  mockLoad.mockReturnValue(new Promise(() => undefined));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useReconciliationAccounts", () => {
  describe("empty guard", () => {
    it("does not subscribe when uid is empty", () => {
      renderHook(() => useReconciliationAccounts(""), { wrapper });
      expect(mockOnValue).not.toHaveBeenCalled();
    });

    it("returns an empty array when uid is empty", () => {
      const { result } = renderHook(() => useReconciliationAccounts(""), {
        wrapper,
      });
      expect(result.current.reconciliationAccounts).toEqual([]);
    });
  });

  describe("static load", () => {
    it("returns the loaded data while the live layer is pending", async () => {
      const loaded = [
        {
          id: "account-1",
          name: "Pursue Checking",
          targetFloat: 2000,
          tier: ReconciliationAccountTier.ShortTerm,
        },
      ];
      mockLoad.mockResolvedValue(loaded);
      mockOnValue.mockReturnValue(mockUnsubscribe);

      const { result } = renderHook(() => useReconciliationAccounts("uid-1"), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.reconciliationAccounts).toEqual(loaded);
      });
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

      const { result } = renderHook(() => useReconciliationAccounts("uid-1"), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.reconciliationAccounts).toEqual([]);
    });

    it("maps snapshot data to ReconciliationAccount objects", async () => {
      mockOnValue.mockImplementation(
        (_ref: unknown, callback: (snap: unknown) => void) => {
          callback({
            exists: () => true,
            val: () => ({
              "account-1": {
                name: "Pursue Checking",
                tier: ReconciliationAccountTier.ShortTerm,
                targetFloat: 2000,
              },
            }),
          });
          return mockUnsubscribe;
        },
      );

      const { result } = renderHook(() => useReconciliationAccounts("uid-1"), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.reconciliationAccounts).toHaveLength(1);
      });

      expect(result.current.reconciliationAccounts[0]).toMatchObject({
        id: "account-1",
        name: "Pursue Checking",
        tier: ReconciliationAccountTier.ShortTerm,
        targetFloat: 2000,
      });
    });

    it("unsubscribes on unmount", () => {
      mockOnValue.mockReturnValue(mockUnsubscribe);
      const { unmount } = renderHook(() => useReconciliationAccounts("uid-1"), {
        wrapper,
      });
      unmount();
      expect(mockUnsubscribe).toHaveBeenCalled();
    });

    it("sets error when both onValue and the static load fail", async () => {
      mockLoad.mockRejectedValue(new Error("request failed"));
      mockOnValue.mockImplementation(
        (_ref: unknown, _cb: unknown, errCb: (err: Error) => void) => {
          errCb(new Error("permission denied"));
          return mockUnsubscribe;
        },
      );

      const { result } = renderHook(() => useReconciliationAccounts("uid-1"), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.error!.message).toBe("permission denied");
    });
  });
});
