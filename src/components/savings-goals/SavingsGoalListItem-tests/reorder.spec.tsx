import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { toast } from "sonner";

import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import { SavingsGoalListItem } from "@/components/savings-goals/SavingsGoalListItem";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const goal: FundedSavingsGoal = {
  id: "goal-2",
  ledgerId: "ledger-1",
  name: "Vacation",
  targetAmount: 3000,
  fundedAmount: 450,
  owedAmount: 0,
  priority: 2,
  kind: "multi",
  purchases: [],
  closedPeriods: [],
};

async function renderItem(
  onReorder: (id: string, other: string) => Promise<void>,
) {
  render(
    <table>
      <tbody>
        <SavingsGoalListItem
          goal={goal}
          isFirst={false}
          isLast={true}
          prevGoalId="goal-1"
          nextGoalId={undefined}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onReorder={onReorder}
        />
      </tbody>
    </table>,
  );
  // Moving lives in the row's ⋯ menu (#826).
  fireEvent.click(
    screen.getByRole("button", {
      name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
    }),
  );
  fireEvent.click(
    await screen.findByRole("menuitem", {
      name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} ${goal.name}`,
    }),
  );
}

describe("SavingsGoalListItem reordering", () => {
  it("swaps the goal with the one above", async () => {
    const onReorder = vi.fn().mockResolvedValue(undefined);
    await renderItem(onReorder);
    expect(onReorder).toHaveBeenCalledWith("goal-2", "goal-1");
  });

  it("shows no error when the reorder succeeds", async () => {
    await renderItem(vi.fn().mockResolvedValue(undefined));
    await Promise.resolve();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says so when the reorder fails", async () => {
    await renderItem(vi.fn().mockRejectedValue(new Error("refused")));
    await vi.waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        SAVINGS_GOAL_LIST_ITEM_COPY.reorderFailedToast,
      );
    });
  });
});
