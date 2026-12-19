import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DashboardPage from "@/app/(app)/dashboard/page";
import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import { DASHBOARD_CARD_COPY } from "@/components/dashboard/DashboardCard/DashboardCard.copy";
import { DASHBOARD_VIEW_COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import {
  makeDashboardLedger,
  makeOutcome,
} from "@/components/dashboard/DashboardView/fixtures";
import { makeInvestmentsSummaryData } from "@/lib/reconciliation/fixtures";

const mocks = vi.hoisted(() => ({
  accounts: vi.fn(),
  annuities: vi.fn(),
  auth: vi.fn(),
  expenses: vi.fn(),
  goals: vi.fn(),
  investments: vi.fn(),
  ledgers: vi.fn(),
  month: vi.fn(),
}));

vi.mock("@/hooks/use-auth", () => ({ useAuth: (): unknown => mocks.auth() }));
vi.mock("@/hooks/use-ledgers", () => ({
  useLedgers: (): unknown => mocks.ledgers(),
}));
vi.mock("@/hooks/use-all-funded-savings-goals", () => ({
  useAllFundedSavingsGoals: (): unknown => mocks.goals(),
}));
vi.mock("@/hooks/use-annuities", () => ({
  useAnnuities: (): unknown => mocks.annuities(),
}));
vi.mock("@/hooks/use-investments-summary", () => ({
  useInvestmentsSummary: (): unknown => mocks.investments(),
}));
vi.mock("@/hooks/use-month-standing", () => ({
  useMonthStanding: (): unknown => mocks.month(),
}));
vi.mock("@/hooks/use-reconciliation-accounts", () => ({
  useReconciliationAccounts: (): unknown => mocks.accounts(),
}));
vi.mock("@/hooks/use-reconciliation-expenses", () => ({
  useReconciliationExpenses: (): unknown => mocks.expenses(),
}));

const investmentsLoaded = {
  ...makeInvestmentsSummaryData(),
  isLoading: false,
  loadFailed: false,
  refreshFailed: false,
};

const monthLoaded = {
  hasCashAccounts: true,
  isLastUnavailable: false,
  isLoading: false,
  lastMonth: "2026-11",
  outcome: makeOutcome(),
  refreshFailed: false,
};

beforeEach(() => {
  mocks.accounts.mockReturnValue({
    isLoading: false,
    reconciliationAccounts: [],
  });
  mocks.annuities.mockReturnValue({ annuities: [], isLoading: false });
  mocks.auth.mockReturnValue({ loading: false, user: { uid: "uid-1" } });
  mocks.expenses.mockReturnValue({
    isLoading: false,
    reconciliationExpenses: [],
  });
  mocks.goals.mockReturnValue({ goals: [], isLoading: false });
  mocks.investments.mockReturnValue(investmentsLoaded);
  mocks.ledgers.mockReturnValue({ error: null, isLoading: false, ledgers: [] });
  mocks.month.mockReturnValue(monthLoaded);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("DashboardPage", () => {
  it("keeps the last ledgers when a refetch fails", () => {
    mocks.ledgers.mockReturnValue({
      error: new Error("offline"),
      isLoading: false,
      ledgers: [
        makeDashboardLedger({ cashBalance: 640, investmentBalance: 0 }),
      ],
    });
    render(<DashboardPage />);
    expect(screen.getByText("$640.00")).toBeDefined();
  });

  it("says the ledgers may be out of date when a refetch fails", () => {
    mocks.ledgers.mockReturnValue({
      error: new Error("offline"),
      isLoading: false,
      ledgers: [makeDashboardLedger()],
    });
    render(<DashboardPage />);
    expect(screen.getByRole("status").textContent).toBe(
      DASHBOARD_CARD_COPY.outOfDate,
    );
  });

  it.each([
    [
      APP_SHELL_COPY.linkAccounts,
      mocks.accounts,
      { error: new Error("offline"), reconciliationAccounts: [] },
    ],
    [
      APP_SHELL_COPY.linkAnnuities,
      mocks.annuities,
      { annuities: [], error: new Error("offline") },
    ],
    [
      APP_SHELL_COPY.linkExpenses,
      mocks.expenses,
      { error: new Error("offline"), reconciliationExpenses: [] },
    ],
    [
      APP_SHELL_COPY.linkGoals,
      mocks.goals,
      { error: new Error("offline"), goals: [] },
    ],
    [
      APP_SHELL_COPY.linkInvestments,
      mocks.investments,
      { ...investmentsLoaded, loadFailed: true },
    ],
    [
      APP_SHELL_COPY.linkReconcile,
      mocks.month,
      { ...monthLoaded, error: new Error("offline") },
    ],
  ])("reports a load error on only the %s card", (title, hook, failed) => {
    hook.mockReturnValue(failed);
    render(<DashboardPage />);
    expect(
      screen.getAllByRole("alert").map((alert) => alert.textContent),
    ).toEqual([DASHBOARD_CARD_COPY.loadError(title)]);
  });

  it.each([
    [
      "Investments",
      mocks.investments,
      { ...investmentsLoaded, refreshFailed: true },
    ],
    ["Reconcile", mocks.month, { ...monthLoaded, refreshFailed: true }],
  ])("says when the %s figures may be out of date", (_title, hook, stale) => {
    hook.mockReturnValue(stale);
    render(<DashboardPage />);
    expect(screen.getByRole("status").textContent).toBe(
      DASHBOARD_CARD_COPY.outOfDate,
    );
  });

  it("reports ledgers that never loaded instead of none", () => {
    mocks.ledgers.mockReturnValue({
      error: new Error("offline"),
      isLoading: false,
      ledgers: [],
    });
    render(<DashboardPage />);
    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.queryByText(DASHBOARD_VIEW_COPY.noLedgers)).toBeNull();
  });

  it("says when a holding behind the month can't be read", () => {
    mocks.month.mockReturnValue({
      ...monthLoaded,
      hasUnreadableHolding: true,
      outcome: makeOutcome({ result: undefined }),
    });
    render(<DashboardPage />);
    expect(
      screen.getByText(DASHBOARD_VIEW_COPY.unreadableHolding),
    ).toBeDefined();
  });

  it("shows nothing until the user is known", () => {
    mocks.auth.mockReturnValue({ loading: true, user: null });
    mocks.ledgers.mockReturnValue({
      error: null,
      isLoading: false,
      ledgers: [],
    });
    const { container } = render(<DashboardPage />);
    expect(container.textContent).toBe("");
  });
});
