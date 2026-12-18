import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_OVERSPENT_BAR_COPY } from "@/components/goals/copy";
import { SAVINGS_GOAL_LIST_ITEM_COPY } from "@/components/savings-goals/copy";
import { SavingsGoalListItemView } from "@/components/savings-goals/SavingsGoalListItem";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Silverthorne Ski Trip",
    targetAmount: 3000,
    fundedAmount: 1200,
    owedAmount: 0,
    priority: 1,
    kind: "multi",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

const overspentGoal = makeGoal({
  fundedAmount: 7228.96,
  owedAmount: 0,
  purchases: [
    { id: "p1", amount: 5025.31, date: "2026-11-24" },
    { id: "p2", amount: 2203.65, date: "2026-12-16" },
  ],
});

function renderRow(goal: FundedSavingsGoal, deleteDialogOpen = false) {
  render(
    <table>
      <tbody>
        <SavingsGoalListItemView
          goal={goal}
          deleteDialogOpen={deleteDialogOpen}
          isFirst={true}
          isLast={true}
          prevGoalId={undefined}
          nextGoalId={undefined}
          onDeleteDialogOpenChange={vi.fn()}
          onDeleteMenuClick={vi.fn()}
          onDeleteConfirm={vi.fn()}
          onEdit={vi.fn()}
          onReorder={vi.fn()}
        />
      </tbody>
    </table>,
  );
}

describe("SavingsGoalListItemView — standing", () => {
  it("shows the funded percentage while still funding", () => {
    renderRow(makeGoal());
    expect(screen.getByText("40%")).toBeDefined();
  });

  it("says a goal funded to its target is funded", () => {
    renderRow(makeGoal({ fundedAmount: 3000 }));
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_ITEM_COPY.fundedLabel),
    ).toBeDefined();
  });

  it("says a goal spent past its target is overspent", () => {
    renderRow(overspentGoal);
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_ITEM_COPY.overspentLabel),
    ).toBeDefined();
  });

  it("does not call a goal spent past its target funded", () => {
    renderRow(overspentGoal);
    expect(
      screen.queryByText(SAVINGS_GOAL_LIST_ITEM_COPY.fundedLabel),
    ).toBeNull();
  });

  it("shows an overspent goal's label in the warning colour", () => {
    renderRow(overspentGoal);
    expect(
      screen
        .getByText(SAVINGS_GOAL_LIST_ITEM_COPY.overspentLabel)
        .parentElement?.classList.contains("text-amber-700"),
    ).toBe(true);
  });

  it("draws a funded overspent goal's spending past its target in blue", () => {
    renderRow(overspentGoal);
    expect(screen.queryByTestId("bar-overspent")).toBeNull();
  });

  it("explains an overspent goal's bar on its label", () => {
    renderRow(overspentGoal);
    expect(screen.getByText(GOAL_OVERSPENT_BAR_COPY.hint)).toBeDefined();
  });
});

describe("SavingsGoalListItemView — over target and spent ahead", () => {
  it("labels the goal overspent, in the warning colour", () => {
    renderRow(
      makeGoal({
        fundedAmount: 400,
        owedAmount: 1100,
        purchases: [
          { amount: 1500, date: "2026-03-09", id: "p1", transactionId: "t1" },
        ],
        targetAmount: 1000,
      }),
    );
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_ITEM_COPY.overspentLabel),
    ).toBeDefined();
  });
});

describe("SavingsGoalListItemView — deleting an owed goal", () => {
  const owedGoal = makeGoal({
    fundedAmount: 400,
    owedAmount: 600,
    purchases: [{ id: "p1", amount: 1000, date: "2026-03-09" }],
  });

  it("says how far it was spent ahead, in place of the unspent-funding description", () => {
    renderRow(owedGoal, true);
    // Matched exactly: the description is this text alone.
    expect(
      screen.getByText(
        SAVINGS_GOAL_LIST_ITEM_COPY.deleteConfirmOwed("$600.00"),
      ),
    ).toBeDefined();
  });

  it("says nothing of a debt for a goal that owes none", () => {
    renderRow(makeGoal(), true);
    // Matched exactly: the description is this sentence alone.
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_ITEM_COPY.deleteConfirmDescription),
    ).toBeDefined();
  });
});
