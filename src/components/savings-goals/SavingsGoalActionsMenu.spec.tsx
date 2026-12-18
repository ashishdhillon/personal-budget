import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SAVINGS_GOAL_LIST_COPY } from "@/components/savings-goals/copy";
import { SavingsGoalActionsMenu } from "@/components/savings-goals/SavingsGoalActionsMenu";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeSavingsGoal(): FundedSavingsGoal {
  return {
    id: "goal-2",
    ledgerId: "ledger-1",
    name: "Vacation",
    targetAmount: 2000,
    fundedAmount: 750,
    owedAmount: 0,
    priority: 2,
    kind: "single",
    purchases: [],
    closedPeriods: [],
  };
}

function renderMenu(
  prevGoalId: string | undefined,
  nextGoalId: string | undefined,
  reorderDisabled = false,
) {
  const onReorder = vi.fn().mockResolvedValue(undefined);
  render(
    <SavingsGoalActionsMenu
      goal={makeSavingsGoal()}
      nextGoalId={nextGoalId}
      onDeleteMenuClick={vi.fn()}
      onReorder={onReorder}
      open={true}
      prevGoalId={prevGoalId}
      reorderDisabled={reorderDisabled}
    />,
  );
  return onReorder;
}

describe("SavingsGoalActionsMenu", () => {
  it("never moves the top goal up", () => {
    const onReorder = renderMenu(undefined, "goal-3");
    fireEvent.click(
      screen.getByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} Vacation`,
      }),
    );
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("never moves the bottom goal down", () => {
    const onReorder = renderMenu("goal-1", undefined);
    fireEvent.click(
      screen.getByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveDownButton} Vacation`,
      }),
    );
    expect(onReorder).not.toHaveBeenCalled();
  });

  describe("while a swap is saving", () => {
    it.each([
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      SAVINGS_GOAL_LIST_COPY.moveDownButton,
    ])("disables %s", (label) => {
      renderMenu("goal-1", "goal-3", true);
      const item = screen.getByRole("menuitem", { name: `${label} Vacation` });
      expect(item.getAttribute("aria-disabled")).toBe("true");
    });

    it.each([
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      SAVINGS_GOAL_LIST_COPY.moveDownButton,
    ])("sends no swap from %s", (label) => {
      const onReorder = renderMenu("goal-1", "goal-3", true);
      fireEvent.click(
        screen.getByRole("menuitem", { name: `${label} Vacation` }),
      );
      expect(onReorder).not.toHaveBeenCalled();
    });
  });
});
