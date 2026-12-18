import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LedgerDetailPage from "@/app/(app)/ledgers/[id]/page";
import {
  LEDGER_DETAIL_COPY,
  LEDGER_GOALS_SUMMARY_COPY,
  LEDGER_NOT_FOUND_COPY,
} from "@/components/ledger-detail/copy";

const ready = { isLoading: false, error: undefined };
const reads = vi.hoisted(() => ({
  auth: {},
  goals: {},
  ledgers: {},
  transactions: {},
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "ledger-1" }) }));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => reads.auth,
}));
vi.mock("@/hooks/use-ledgers", () => ({ useLedgers: () => reads.ledgers }));
vi.mock("@/hooks/use-savings-goals", () => ({
  useSavingsGoals: () => reads.goals,
}));
vi.mock("@/hooks/use-transactions", () => ({
  useTransactions: () => reads.transactions,
}));

afterEach(cleanup);
beforeEach(() => {
  reads.auth = { user: { uid: "uid-1" }, loading: false };
  reads.ledgers = {
    ledgers: [
      {
        id: "ledger-1",
        name: "Vacation",
        cashBalance: 0,
        investmentBalance: 0,
      },
    ],
    isLoading: false,
    error: null,
  };
  reads.transactions = { transactions: [], ...ready };
  reads.goals = { savingsGoals: [], ...ready };
});

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedgerDetailPage />
    </QueryClientProvider>,
  );
}

const nextSteps = () => screen.queryByText(LEDGER_DETAIL_COPY.nextStepsTitle);

describe("LedgerDetailPage", () => {
  it("offers next steps once everything loaded empty", () => {
    renderPage();
    expect(nextSteps()).not.toBeNull();
  });

  it("does not offer next steps while transactions load", () => {
    reads.transactions = { transactions: [], ...ready, isLoading: true };
    renderPage();
    expect(nextSteps()).toBeNull();
  });

  it("does not offer next steps while goals load", () => {
    reads.goals = { savingsGoals: [], ...ready, isLoading: true };
    renderPage();
    expect(nextSteps()).toBeNull();
  });

  it("shows the error when transactions fail to load", () => {
    reads.transactions = { transactions: [], ...ready, error: new Error("no") };
    renderPage();
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("shows the error when goals fail to load", () => {
    reads.goals = { savingsGoals: [], ...ready, error: new Error("no") };
    renderPage();
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("shows the error when the ledger fails to load", () => {
    reads.ledgers = { ledgers: [], isLoading: false, error: new Error("500") };
    renderPage();
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("shows no error when only a refetch of the cached ledgers failed", () => {
    reads.ledgers = { ...reads.ledgers, error: new Error("500") };
    renderPage();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  describe("a ledger ID that matches no ledger", () => {
    const notFound = () =>
      screen.queryByRole("heading", { name: LEDGER_NOT_FOUND_COPY.title });
    const otherLedger = {
      id: "ledger-2",
      name: "Groceries",
      cashBalance: 0,
      investmentBalance: 0,
    };

    it("says the ledger was not found once the ledgers loaded", () => {
      reads.ledgers = { ledgers: [otherLedger], isLoading: false, error: null };
      renderPage();
      expect(notFound()).not.toBeNull();
    });

    it("offers no deposit, expense or goal actions", () => {
      reads.ledgers = { ledgers: [otherLedger], isLoading: false, error: null };
      renderPage();
      const actions = [
        LEDGER_DETAIL_COPY.addDepositButton,
        LEDGER_DETAIL_COPY.addExpenseButton,
        LEDGER_GOALS_SUMMARY_COPY.addGoalButton,
      ].filter((name) => screen.queryByRole("button", { name }) !== null);
      expect(actions).toEqual([]);
    });

    it("waits while signing in, before the ledgers query can run", () => {
      reads.auth = { user: undefined, loading: true };
      reads.ledgers = { ledgers: [], isLoading: false, error: null };
      renderPage();
      expect(notFound()).toBeNull();
    });

    it("waits while the ledgers load", () => {
      reads.ledgers = { ledgers: [], isLoading: true, error: null };
      renderPage();
      expect(notFound()).toBeNull();
    });

    it("leaves the message out when the first load failed", () => {
      reads.ledgers = {
        ledgers: [],
        isLoading: false,
        error: new Error("500"),
      };
      renderPage();
      expect(notFound()).toBeNull();
    });

    it("leaves the message out when a refetch failed", () => {
      reads.ledgers = {
        ledgers: [otherLedger],
        isLoading: false,
        error: new Error("500"),
      };
      renderPage();
      expect(notFound()).toBeNull();
    });
  });
});
