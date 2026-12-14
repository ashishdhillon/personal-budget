import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";

import { useReconciliation } from "./use-reconciliation";

const checking = {
  id: "checking",
  name: "Checking",
  tier: ReconciliationAccountTier.ShortTerm,
};

const mockAccounts = vi.fn(() => ({
  error: undefined as Error | undefined,
  isLoading: false,
  reconciliationAccounts: [checking],
}));
const mockGetLedgerMonthFigures = vi.fn();

vi.mock("./use-reconciliation-accounts", () => ({
  useReconciliationAccounts: () => mockAccounts(),
}));

vi.mock("./use-reconciliation-expenses", () => ({
  useReconciliationExpenses: () => ({
    error: undefined,
    isLoading: false,
    reconciliationExpenses: [],
  }),
}));

vi.mock("./use-investment-accounts", () => ({
  useInvestmentAccounts: () => ({
    accounts: [
      { currentPercent: 100, id: "stocks", name: "Stocks", targetPercent: 100 },
    ],
    error: undefined,
    isLoading: false,
  }),
}));

vi.mock("./use-reconciliation-posture", () => ({
  useReconciliationPosture: () => ({
    error: undefined,
    isLoading: false,
    posture: Posture.Aggressive,
  }),
}));

vi.mock("@/services/ledger-figures", () => ({
  getLedgerMonthFigures: (month: string): unknown =>
    mockGetLedgerMonthFigures(month),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  onlineManager.setOnline(true);
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

const entries = {
  accountBalances: { checking: 1000 },
  alreadyInvestedThisMonth: 0,
  expenseAmounts: {},
  holdingBalances: { stocks: 300 },
};

describe("useReconciliation", () => {
  it("requests the ledger figures for the selected month", async () => {
    mockGetLedgerMonthFigures.mockResolvedValue([]);
    renderHook(() => useReconciliation("uid-1", "2026-05", entries), {
      wrapper,
    });
    await waitFor(() => {
      expect(mockGetLedgerMonthFigures).toHaveBeenCalledWith("2026-05");
    });
  });

  it("computes the recommendation from the month's ledger figures", async () => {
    mockGetLedgerMonthFigures.mockResolvedValue([
      makeLedgerMonthFigures({
        investmentBalance: 550,
        monthlyInvestmentTarget: 250,
      }),
    ]);
    const { result } = renderHook(
      () => useReconciliation("uid-1", "2026-05", entries),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.outcome.result?.recommendedInvestment).toBe(250);
    });
  });

  it("reports a missing holding balance", () => {
    mockGetLedgerMonthFigures.mockResolvedValue([]);
    const { result } = renderHook(
      () =>
        useReconciliation("uid-1", "2026-05", {
          ...entries,
          holdingBalances: {},
        }),
      { wrapper },
    );
    expect(result.current.outcome.missingHoldingIds).toEqual(["stocks"]);
  });

  it("surfaces a subscription error", () => {
    const error = new Error("permission denied");
    mockAccounts.mockReturnValue({
      error,
      isLoading: false,
      reconciliationAccounts: [checking],
    });
    mockGetLedgerMonthFigures.mockResolvedValue([]);
    const { result } = renderHook(
      () => useReconciliation("uid-1", "2026-05", entries),
      { wrapper },
    );
    expect(result.current.error).toBe(error);
  });

  it("is loading while the ledger figures are pending", () => {
    mockGetLedgerMonthFigures.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(
      () => useReconciliation("uid-1", "2026-05", entries),
      { wrapper },
    );
    expect(result.current.isLoading).toBe(true);
  });

  it("stays loading while the ledger figures wait for the network", () => {
    onlineManager.setOnline(false);
    const { result } = renderHook(
      () => useReconciliation("uid-1", "2026-05", entries),
      { wrapper },
    );
    expect(result.current.isLoading).toBe(true);
  });

  it("surfaces a ledger figures error", async () => {
    const error = new Error("figures failed");
    mockGetLedgerMonthFigures.mockRejectedValue(error);
    const { result } = renderHook(
      () => useReconciliation("uid-1", "2026-05", entries),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.error).toBe(error);
    });
  });
});
