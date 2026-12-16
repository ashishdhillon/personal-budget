import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useLedgers } from "@/hooks/use-ledgers";
import type { Ledger } from "@/lib/types";
import * as ledgersService from "@/services/ledgers";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
});

function makeLedger(overrides: Partial<Ledger> = {}): Ledger {
  return {
    id: "test-id",
    name: "Test Ledger",
    cashCap: undefined,
    cashBalance: 100,
    investmentBalance: 50,
    ...overrides,
  };
}

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("useLedgers", () => {
  describe("enabled guard", () => {
    it("does not fetch when uid is empty", () => {
      const spy = vi.spyOn(ledgersService, "getLedgers");
      renderHook(() => useLedgers(""), { wrapper: makeWrapper() });
      expect(spy).not.toHaveBeenCalled();
    });

    it("fetches when uid is non-empty", async () => {
      const spy = vi.spyOn(ledgersService, "getLedgers").mockResolvedValue([]);
      renderHook(() => useLedgers("uid-123"), { wrapper: makeWrapper() });
      await waitFor(() => {
        expect(spy).toHaveBeenCalledWith();
      });
    });
  });

  describe("isLoading", () => {
    it("is false when uid is empty", () => {
      const { result } = renderHook(() => useLedgers(""), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isLoading).toBe(false);
    });

    it("stays true while the first load waits for the network", () => {
      onlineManager.setOnline(false);
      const { result } = renderHook(() => useLedgers("uid-123"), {
        wrapper: makeWrapper(),
      });
      expect(result.current.isLoading).toBe(true);
    });
  });

  describe("data default", () => {
    it("returns an empty array when data is undefined (query disabled)", () => {
      const { result } = renderHook(() => useLedgers(""), {
        wrapper: makeWrapper(),
      });
      expect(result.current.ledgers).toEqual([]);
    });

    it("returns ledgers from the service when the query resolves", async () => {
      const ledger = makeLedger({ id: "abc", name: "My Ledger" });
      vi.spyOn(ledgersService, "getLedgers").mockResolvedValue([ledger]);
      const { result } = renderHook(() => useLedgers("uid-456"), {
        wrapper: makeWrapper(),
      });
      await waitFor(() => {
        expect(result.current.ledgers).toEqual([ledger]);
      });
    });
  });
});
