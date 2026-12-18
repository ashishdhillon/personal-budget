import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import GoalPurchasePage from "@/app/(app)/goals/[goalId]/purchase/page";
import { GOAL_PURCHASE_PAGE_COPY } from "@/components/goal-purchase/copy";

const found = vi.hoisted(() => ({ isLoading: false }));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));
vi.mock("@/hooks/use-funded-savings-goal", () => ({
  useFundedSavingsGoal: () => ({
    error: undefined,
    fundedLedgerId: "",
    goal: undefined,
    inflows: [],
    isLoading: found.isLoading,
    ledgerGoals: [],
    transactions: [],
  }),
}));
vi.mock("@/hooks/use-ledgers", () => ({
  invalidateLedgers: vi.fn(),
  useLedgers: () => ({ isLoading: false, ledgers: [] }),
}));

afterEach(cleanup);

async function renderPage() {
  await act(async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Suspense>
          <GoalPurchasePage params={Promise.resolve({ goalId: "goal-1" })} />
        </Suspense>
      </QueryClientProvider>,
    );
    await Promise.resolve();
  });
}

const notFound = () =>
  screen.queryByText(GOAL_PURCHASE_PAGE_COPY.goalNotFoundMessage);

describe("GoalPurchasePage without its goal", () => {
  it("says the goal could not be found", async () => {
    found.isLoading = false;
    await renderPage();
    expect(notFound()).not.toBeNull();
  });

  it("doesn't say so while the goal loads", async () => {
    found.isLoading = true;
    await renderPage();
    expect(notFound()).toBeNull();
  });
});
