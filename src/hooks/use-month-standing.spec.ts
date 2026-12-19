import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useMonthStanding } from "@/hooks/use-month-standing";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";

const mocks = vi.hoisted(() => ({
  accounts: vi.fn(),
  reconciliation: vi.fn(),
  status: vi.fn((): object => ({})),
  stored: vi.fn(),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: (...args: unknown[]): unknown => {
    mocks.reconciliation(...args);
    return {
      accounts: mocks.accounts(),
      error: undefined,
      isLoading: false,
      outcome: undefined,
      refreshFailed: false,
      ...mocks.status(),
    };
  },
}));

vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: (_uid: string, month: string): unknown =>
    mocks.stored(month),
}));

function storeMonths(months: Record<string, Reconciliation>) {
  mocks.stored.mockImplementation((month: string) => ({
    data: months[month] ?? null,
    error: undefined,
    isLoading: false,
  }));
}

/** Gives one month's stored record this state; the other has loaded empty. */
function mockMonth(
  month: string,
  state: { error?: Error; isLoading?: boolean },
) {
  mocks.stored.mockImplementation((requested: string) => ({
    data: null,
    error: undefined,
    isLoading: false,
    ...(requested === month ? state : {}),
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 18, 12));
  mocks.accounts.mockReturnValue([]);
  mocks.status.mockReturnValue({});
  storeMonths({});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("useMonthStanding", () => {
  it("works this month out from its stored inputs", () => {
    storeMonths({
      "2026-12": makeReconciliation({ accountBalances: { checking: 815 } }),
    });
    renderHook(() => useMonthStanding("uid-1"));
    expect(mocks.reconciliation).toHaveBeenCalledWith(
      "uid-1",
      "2026-12",
      expect.objectContaining({ accountBalances: { checking: 815 } }),
    );
  });

  it("gives last month as it closed", () => {
    const closed = makeClosedMonth();
    storeMonths({ "2026-11": makeReconciliation({ closed }) });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.lastClosed).toBe(closed);
  });

  it("says when last month's snapshot can't be read", () => {
    storeMonths({ "2026-11": makeReconciliation({ closedUnreadable: true }) });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.isLastUnavailable).toBe(true);
  });

  it("says when last month's record can't be loaded", () => {
    mockMonth("2026-11", { error: new Error("offline") });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.isLastUnavailable).toBe(true);
  });

  it("surfaces an error loading this month's inputs", () => {
    const error = new Error("offline");
    mockMonth("2026-12", { error });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.error).toBe(error);
  });

  it.each(["2026-11", "2026-12"])("is loading while %s loads", (month) => {
    mockMonth(month, { isLoading: true });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.isLoading).toBe(true);
  });

  it("surfaces an error working the month out", () => {
    const error = new Error("offline");
    mocks.status.mockReturnValue({ error });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.error).toBe(error);
  });

  it("is loading while the month is being worked out", () => {
    mocks.status.mockReturnValue({ isLoading: true });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.isLoading).toBe(true);
  });

  it("says when the figures may be out of date", () => {
    mocks.status.mockReturnValue({ refreshFailed: true });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.refreshFailed).toBe(true);
  });

  it("says when a holding can't be read", () => {
    mocks.status.mockReturnValue({ hasUnreadableHolding: true });
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.hasUnreadableHolding).toBe(true);
  });

  it("doesn't count an investment-tier account as cash", () => {
    mocks.accounts.mockReturnValue([
      { id: "a", name: "401k", tier: ReconciliationAccountTier.Investment },
    ]);
    const { result } = renderHook(() => useMonthStanding("uid-1"));
    expect(result.current.hasCashAccounts).toBe(false);
  });
});
