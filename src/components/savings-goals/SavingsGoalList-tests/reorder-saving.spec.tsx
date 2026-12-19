import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { toast } from "sonner";

import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import { SavingsGoalListView } from "@/components/savings-goals/SavingsGoalList";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function makeSavingsGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 5000,
    fundedAmount: 1000,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

/** A swap whose save the test settles by hand. */
function makePendingSwap() {
  let resolve: () => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const onReorder = vi.fn(
    () =>
      new Promise<void>((res, rej) => {
        resolve = res;
        reject = rej;
      }),
  );
  return {
    onReorder,
    resolve: () => {
      resolve();
    },
    reject: (error: Error) => {
      reject(error);
    },
  };
}

function renderTwoGoals(
  onReorder: (goalId: string, swapWithId: string) => Promise<void>,
) {
  render(
    <SavingsGoalListView
      goals={[
        makeSavingsGoal({ id: "a", name: "First", priority: 1 }),
        makeSavingsGoal({ id: "b", name: "Second", priority: 2 }),
      ]}
      onDelete={vi.fn()}
      onEdit={vi.fn().mockResolvedValue(undefined)}
      onReorder={onReorder}
    />,
  );
}

/** Opens a row's ⋯ menu, closing any other first, and finds a move item. */
async function findMoveItem(rowIndex: number, label: string, name: string) {
  const openMenu = screen.queryByRole("menu");
  if (openMenu !== null) {
    fireEvent.keyDown(openMenu, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).toBeNull();
    });
  }
  const trigger = screen.getAllByRole("button", {
    name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
  })[rowIndex];
  if (trigger === undefined) throw new Error("No menu for that row");
  fireEvent.click(trigger);
  return screen.findByRole("menuitem", { name: `${label} ${name}` });
}

async function moveSecondUp() {
  fireEvent.click(
    await findMoveItem(1, SAVINGS_GOAL_LIST_COPY.moveUpButton, "Second"),
  );
}

describe("SavingsGoalListView — reorder while a swap is saving (#864)", () => {
  it("sends no second swap on a double-click", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    const item = await findMoveItem(
      1,
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      "Second",
    );
    fireEvent.click(item);
    fireEvent.click(item);
    expect(swap.onReorder).toHaveBeenCalledTimes(1);
  });

  it("sends no second swap when both clicks land before a re-render", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    const item = await findMoveItem(
      1,
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      "Second",
    );
    // One act: React renders the disabled items only after both clicks.
    act(() => {
      item.click();
      item.click();
    });
    expect(swap.onReorder).toHaveBeenCalledTimes(1);
  });

  it("sends no second swap when the menu is reopened", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    await moveSecondUp();
    expect(swap.onReorder).toHaveBeenCalledTimes(1);
  });

  it("disables the moved goal's move items", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    const item = await findMoveItem(
      1,
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      "Second",
    );
    expect(item.getAttribute("aria-disabled")).toBe("true");
  });

  it("disables the other goal's move items", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    const item = await findMoveItem(
      0,
      SAVINGS_GOAL_LIST_COPY.moveDownButton,
      "First",
    );
    expect(item.getAttribute("aria-disabled")).toBe("true");
  });

  it("enables the move items again once the swap saves", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    await act(async () => {
      swap.resolve();
      await Promise.resolve();
    });
    const item = await findMoveItem(
      1,
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      "Second",
    );
    expect(item.getAttribute("aria-disabled")).toBeNull();
  });

  it("enables the move items again when the swap fails", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    await act(async () => {
      swap.reject(new Error("refused"));
      await Promise.resolve();
    });
    const item = await findMoveItem(
      1,
      SAVINGS_GOAL_LIST_COPY.moveUpButton,
      "Second",
    );
    expect(item.getAttribute("aria-disabled")).toBeNull();
  });

  it("shows the reorder-failed toast when the swap fails", async () => {
    const swap = makePendingSwap();
    renderTwoGoals(swap.onReorder);
    await moveSecondUp();
    await act(async () => {
      swap.reject(new Error("refused"));
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        SAVINGS_GOAL_LIST_ITEM_COPY.reorderFailedToast,
      );
    });
  });
});
