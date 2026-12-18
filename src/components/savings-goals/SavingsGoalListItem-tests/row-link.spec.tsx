import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import { SavingsGoalListView } from "@/components/savings-goals/SavingsGoalList";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

const goal: FundedSavingsGoal = {
  id: "goal-7",
  ledgerId: "ledger-1",
  name: "Winter tires",
  targetAmount: 900,
  fundedAmount: 300,
  owedAmount: 0,
  priority: 1,
  kind: "single",
  purchases: [],
  closedPeriods: [],
};

// Following the link would navigate the test page; count the clicks instead.
const linkClick = vi.fn();

beforeEach(() => {
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(linkClick);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  linkClick.mockReset();
});

function renderGoal() {
  render(
    <SavingsGoalListView
      goals={[goal]}
      onDelete={vi.fn()}
      onEdit={vi.fn().mockResolvedValue(undefined)}
      onReorder={vi.fn().mockResolvedValue(undefined)}
    />,
  );
}

describe("SavingsGoalListView — columns", () => {
  it("lists name, funded, progress, then target", () => {
    renderGoal();
    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers.slice(1, 5)).toEqual([
      SAVINGS_GOAL_LIST_COPY.columnName,
      SAVINGS_GOAL_LIST_COPY.columnFunded,
      SAVINGS_GOAL_LIST_COPY.columnProgress,
      SAVINGS_GOAL_LIST_COPY.columnTarget,
    ]);
  });
});

describe("SavingsGoalListView — row link", () => {
  it("links the goal's name to its page", () => {
    renderGoal();
    expect(
      screen.getByRole("link", { name: goal.name }).getAttribute("href"),
    ).toBe("/goals/goal-7/purchase");
  });

  it("follows the link from anywhere in the row", () => {
    renderGoal();
    fireEvent.click(screen.getByText("$300.00"));
    expect(linkClick).toHaveBeenCalledTimes(1);
  });

  it("leaves the row's menu to the menu", () => {
    renderGoal();
    fireEvent.click(
      screen.getByRole("button", {
        name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
      }),
    );
    expect(linkClick).not.toHaveBeenCalled();
  });

  it("ignores clicks that reach the row through a portal", async () => {
    renderGoal();
    fireEvent.click(
      screen.getByRole("button", {
        name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
      }),
    );
    // The Delete item lives in a portal outside the row's DOM.
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: SAVINGS_GOAL_LIST_ITEM_COPY.deleteMenuLabel,
      }),
    );
    expect(linkClick).not.toHaveBeenCalled();
  });
});
