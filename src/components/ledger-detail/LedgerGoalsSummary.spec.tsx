import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LEDGER_GOALS_SUMMARY_COPY } from "@/components/ledger-detail/copy";
import { LedgerGoalsSummary } from "@/components/ledger-detail/LedgerGoalsSummary";
import { SAVINGS_GOAL_LIST_COPY } from "@/components/savings-goals";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeSavingsGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "rainy-day",
    name: "Goal",
    targetAmount: 1000,
    fundedAmount: 100,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

function makeGoals(count: number) {
  // Listed out of order, so the summary has to sort them.
  return Array.from({ length: count }, (_, index) =>
    makeSavingsGoal({
      id: `goal-${String(count - index)}`,
      name: `Goal ${String(count - index)}`,
      priority: count - index,
    }),
  );
}

function renderSummary(
  openGoals: FundedSavingsGoal[],
  state: { hideList?: boolean; isLoading?: boolean } = {},
) {
  render(
    <LedgerGoalsSummary
      {...state}
      openGoals={openGoals}
      onAddGoal={vi.fn()}
      onDeleteGoal={vi.fn()}
      onEditGoal={vi.fn().mockResolvedValue(undefined)}
      onReorderGoal={vi.fn().mockResolvedValue(undefined)}
    />,
  );
}

function shownGoalNames() {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td:nth-child(2)")?.textContent);
}

describe("LedgerGoalsSummary", () => {
  it("shows the top three goals by priority", () => {
    renderSummary(makeGoals(5));
    expect(shownGoalNames()).toEqual(["Goal 1", "Goal 2", "Goal 3"]);
  });

  it("links to the ledger's goals on the Goals page when there are more", () => {
    renderSummary(makeGoals(4));
    expect(
      screen
        .getByRole("link", { name: LEDGER_GOALS_SUMMARY_COPY.seeAllLink(4) })
        .getAttribute("href"),
    ).toBe("/goals?ledger=rainy-day");
  });

  it("has no link when exactly three goals show", () => {
    renderSummary(makeGoals(3));
    expect(
      screen.queryByRole("link", {
        name: LEDGER_GOALS_SUMMARY_COPY.seeAllLink(3),
      }),
    ).toBeNull();
  });

  it("keeps the empty state when the ledger has no open goals", () => {
    renderSummary([]);
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_COPY.emptyStateMessage),
    ).toBeDefined();
  });

  it("shows no goals while they load", () => {
    renderSummary(makeGoals(2), { isLoading: true });
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("leaves the list out when asked", () => {
    renderSummary(makeGoals(2), { hideList: true });
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("names its section by its heading", () => {
    renderSummary([]);
    expect(
      screen.getByRole("region", { name: LEDGER_GOALS_SUMMARY_COPY.title }),
    ).toBeDefined();
  });
});
