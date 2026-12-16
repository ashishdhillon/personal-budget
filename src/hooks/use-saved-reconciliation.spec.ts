import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSavedReconciliation } from "@/hooks/use-saved-reconciliation";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import * as reconciliationsService from "@/services/reconciliations";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("useSavedReconciliation", () => {
  it("requests the month's saved reconciliation", async () => {
    const spy = vi
      .spyOn(reconciliationsService, "getReconciliation")
      .mockResolvedValue(undefined);
    renderHook(() => useSavedReconciliation("uid-1", "2026-10"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith("2026-10");
    });
  });

  it("returns the saved reconciliation", async () => {
    const reconciliation = makeReconciliation();
    vi.spyOn(reconciliationsService, "getReconciliation").mockResolvedValue(
      reconciliation,
    );
    const { result } = renderHook(
      () => useSavedReconciliation("uid-1", "2026-11"),
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(result.current.data).toEqual(reconciliation);
    });
  });

  it("succeeds with no data when the month was never saved", async () => {
    vi.spyOn(reconciliationsService, "getReconciliation").mockResolvedValue(
      undefined,
    );
    const { result } = renderHook(
      () => useSavedReconciliation("uid-1", "2026-11"),
      { wrapper: makeWrapper() },
    );
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toBeNull();
  });

  it("does not request without a user", () => {
    const spy = vi.spyOn(reconciliationsService, "getReconciliation");
    renderHook(() => useSavedReconciliation("", "2026-11"), {
      wrapper: makeWrapper(),
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
