import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LedgerDetailPage from "@/app/(app)/ledgers/[id]/page";
import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";

const ready = { isLoading: false, error: undefined };
const reads = vi.hoisted(() => ({
  goals: {},
  ledgers: {},
  transactions: {},
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "ledger-1" }) }));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { uid: "uid-1" }, loading: false }),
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
});
