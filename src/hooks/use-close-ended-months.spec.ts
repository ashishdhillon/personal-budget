import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  useCloseEndedMonths,
  useCloseEndedMonthsOnLoad,
} from "@/hooks/use-close-ended-months";
import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";
import { getReconciliationStatus } from "@/services/reconciliations";

vi.mock("@/services/reconciliations", () => ({
  getReconciliationStatus: vi.fn(),
}));

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-12-16T09:00:00.000Z"));
  vi.mocked(getReconciliationStatus).mockResolvedValue({
    hasEnded: true,
    reconciliation: null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("useCloseEndedMonthsOnLoad", () => {
  function renderOnLoad(uid = "uid-1") {
    return renderHook(
      () => {
        useCloseEndedMonthsOnLoad(uid);
      },
      {
        wrapper: makeWrapper(newClient()),
      },
    );
  }

  it("reads the latest ended month through the server", async () => {
    renderOnLoad();
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledExactlyOnceWith(
        "2026-11",
      );
    });
  });

  it("reads nothing while signed out", async () => {
    renderOnLoad("");
    await vi.advanceTimersByTimeAsync(10);
    expect(getReconciliationStatus).not.toHaveBeenCalled();
  });

  it("reads again once another month has ended", async () => {
    renderOnLoad();
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledOnce();
    });
    vi.setSystemTime(new Date("2027-01-01T11:59:30.000Z"));
    await vi.advanceTimersByTimeAsync(60 * 1000);
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenLastCalledWith("2026-12");
    });
  });

  it("doesn't read again before the month has ended everywhere", async () => {
    renderOnLoad();
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledOnce();
    });
    vi.setSystemTime(new Date("2027-01-01T11:00:00.000Z"));
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(getReconciliationStatus).toHaveBeenCalledOnce();
  });

  it("asks again while the server says the month hasn't ended", async () => {
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: false,
      reconciliation: null,
    });
    renderOnLoad();
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledOnce();
    });
    await vi.advanceTimersByTimeAsync(60 * 1000);
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledTimes(2);
    });
  });
});

describe("useCloseEndedMonths", () => {
  function renderPending(month: string | undefined) {
    return renderHook(() => useCloseEndedMonths("uid-1", month), {
      wrapper: makeWrapper(newClient()),
    });
  }

  it("reads nothing without a pending month", async () => {
    renderPending(undefined);
    await vi.advanceTimersByTimeAsync(10);
    expect(getReconciliationStatus).not.toHaveBeenCalled();
  });

  it("reads the pending month through the server", async () => {
    renderPending("2026-11");
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledExactlyOnceWith(
        "2026-11",
      );
    });
  });

  it("is still open when the server says it hasn't ended", async () => {
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: false,
      reconciliation: makeReconciliation(),
    });
    const { result } = renderPending("2026-11");
    await waitFor(() => {
      expect(result.current.stillOpen).toBe(true);
    });
  });

  it("failed to close when the server says it ended without a snapshot", async () => {
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: true,
      reconciliation: makeReconciliation(),
    });
    const { result } = renderPending("2026-11");
    await waitFor(() => {
      expect(result.current.failed).toBe(true);
    });
  });

  it("didn't fail once the server returns the snapshot", async () => {
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: true,
      reconciliation: makeReconciliation({ closed: makeClosedMonth() }),
    });
    const { result } = renderPending("2026-11");
    await waitFor(() => {
      expect(getReconciliationStatus).toHaveBeenCalledOnce();
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(result.current.failed).toBe(false);
  });
});
