import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useStoredReconciliation } from "@/hooks/use-stored-reconciliation";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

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

// The static load never answers, so only the live value is under test.
vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(() => new Promise(() => undefined)),
}));

beforeEach(() => {
  mockOnValue.mockImplementation(
    (_ref: unknown, callback: (snap: unknown) => void) => {
      callback({ val: () => "not a reconciliation" });
      return vi.fn();
    },
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderMalformedMonth() {
  const client = new QueryClient();
  return renderHook(() => useStoredReconciliation("uid-1", "2026-11"), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
}

describe("useStoredReconciliation with a malformed month", () => {
  it("reads the month as blank", async () => {
    const { result } = renderMalformedMonth();
    await waitFor(() => {
      expect(result.current.data).toBeNull();
    });
  });

  it("reports the month by its path", async () => {
    renderMalformedMonth();
    await waitFor(() => {
      expect(reportUnreadableRecord).toHaveBeenCalledWith(
        "reconciliations/2026-11",
        expect.any(Error),
      );
    });
  });
});
