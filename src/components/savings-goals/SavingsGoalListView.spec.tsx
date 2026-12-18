import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_CASH_CAP_WARNING_COPY } from "@/components/goals/copy";
import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import { SavingsGoalListView } from "@/components/savings-goals/SavingsGoalList";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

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

describe("SavingsGoalListView — edit and reorder actions", () => {
  describe("An edit action on each goal row opens a pre-populated edit dialog", () => {
    it("renders an edit button for each goal row", () => {
      const goals = [
        makeSavingsGoal({ id: "a", name: "Goal A", priority: 1 }),
        makeSavingsGoal({ id: "b", name: "Goal B", priority: 2 }),
      ];
      const onEdit = vi.fn().mockResolvedValue(undefined);
      const onReorder = vi.fn().mockResolvedValue(undefined);
      render(
        <SavingsGoalListView
          goals={goals}
          onDelete={vi.fn()}
          onEdit={onEdit}
          onReorder={onReorder}
        />,
      );
      expect(
        screen.getAllByRole("button", { name: /edit/i }).length,
      ).toBeGreaterThanOrEqual(2);
    });
  });

  describe("Priority can be reordered from each goal's menu", () => {
    function renderTwoGoals(onReorder = vi.fn().mockResolvedValue(undefined)) {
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
      return onReorder;
    }

    function openMenu(rowIndex: number) {
      const triggers = screen.getAllByRole("button", {
        name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
      });
      const trigger = triggers[rowIndex];
      if (trigger === undefined) throw new Error("No menu for that row");
      fireEvent.click(trigger);
    }

    it("keeps the move buttons out of the row itself", () => {
      renderTwoGoals();
      expect(
        screen.queryByRole("button", {
          name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} Second`,
        }),
      ).toBeNull();
    });

    it("offers move up for a goal that is not first", async () => {
      renderTwoGoals();
      openMenu(1);
      const item = await screen.findByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} Second`,
      });
      expect(item.getAttribute("aria-disabled")).toBeNull();
    });

    it("disables move up for the first goal", async () => {
      renderTwoGoals();
      openMenu(0);
      const item = await screen.findByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} First`,
      });
      expect(item.getAttribute("aria-disabled")).toBe("true");
    });

    it("offers move down for a goal that is not last", async () => {
      renderTwoGoals();
      openMenu(0);
      const item = await screen.findByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveDownButton} First`,
      });
      expect(item.getAttribute("aria-disabled")).toBeNull();
    });

    it("disables move down for the last goal", async () => {
      renderTwoGoals();
      openMenu(1);
      const item = await screen.findByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveDownButton} Second`,
      });
      expect(item.getAttribute("aria-disabled")).toBe("true");
    });

    it("swaps the goal with the one above when move up is chosen", async () => {
      const onReorder = renderTwoGoals();
      openMenu(1);
      fireEvent.click(
        await screen.findByRole("menuitem", {
          name: `${SAVINGS_GOAL_LIST_COPY.moveUpButton} Second`,
        }),
      );
      await waitFor(() => {
        expect(onReorder).toHaveBeenCalledWith("b", "a");
      });
    });

    it("swaps the goal with the one below when move down is chosen", async () => {
      const onReorder = renderTwoGoals();
      openMenu(0);
      fireEvent.click(
        await screen.findByRole("menuitem", {
          name: `${SAVINGS_GOAL_LIST_COPY.moveDownButton} First`,
        }),
      );
      await waitFor(() => {
        expect(onReorder).toHaveBeenCalledWith("a", "b");
      });
    });
  });
});

describe("SavingsGoalListView — purchases", () => {
  function renderGoal(fundedAmount: number, spent: number) {
    render(
      <SavingsGoalListView
        goals={[
          makeSavingsGoal({
            targetAmount: 3000,
            fundedAmount,
            owedAmount: Math.max(0, spent - fundedAmount),
            purchases: [
              {
                id: "p1",
                amount: spent,
                date: "2026-03-09",
                transactionId: "t",
              },
            ],
          }),
        ]}
        onDelete={vi.fn()}
        onEdit={vi.fn().mockResolvedValue(undefined)}
        onReorder={vi.fn().mockResolvedValue(undefined)}
      />,
    );
  }

  it("shows the funding, spent or not, as funded", () => {
    renderGoal(900, 640);
    expect(screen.getByText("$900.00")).toBeDefined();
  });

  it("shows only what is funded when more was spent", () => {
    renderGoal(400, 640);
    expect(screen.getByText("$400.00")).toBeDefined();
  });

  it("labels a goal owed for spending beyond its funding", () => {
    renderGoal(400, 640);
    expect(
      screen.getByText(SAVINGS_GOAL_LIST_ITEM_COPY.owedLabel),
    ).toBeDefined();
  });
});

describe("SavingsGoalListView — pinned actions column", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderGoalAboveCashCap() {
    render(
      <SavingsGoalListView
        cashCap={1000}
        goals={[makeSavingsGoal({ targetAmount: 5000 })]}
        onDelete={vi.fn()}
        onEdit={vi.fn().mockResolvedValue(undefined)}
        onReorder={vi.fn().mockResolvedValue(undefined)}
      />,
    );
  }

  /** Focuses the warning with its left edge at `warningX` in a 300px table. */
  function focusWarningAt(warningX: number) {
    renderGoalAboveCashCap();
    const warning = screen
      .getByText(GOAL_CASH_CAP_WARNING_COPY.label("$1,000.00"))
      .closest("button");
    const scroller = warning?.closest<HTMLElement>("[data-goals-scroller]");
    if (!warning || !scroller) throw new Error("Expected a warning button");
    vi.spyOn(warning, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: warningX, width: 20 }),
    );
    vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, width: 300 }),
    );
    fireEvent.focus(warning);
    return scroller;
  }

  it("scrolls the table until a focused cash cap warning clears the pinned column", () => {
    // The warning's right edge (250) plus the 104px clearance passes the
    // table's right edge (300) by 54px.
    expect(focusWarningAt(230).scrollLeft).toBe(54);
  });

  it("leaves the table alone when a focused cash cap warning is already clear", () => {
    // 120 + 104 stays inside the table's 300px.
    expect(focusWarningAt(100).scrollLeft).toBe(0);
  });
});

describe("SavingsGoalListView — limit", () => {
  function renderFourGoals(onReorder = vi.fn().mockResolvedValue(undefined)) {
    render(
      <SavingsGoalListView
        goals={[
          makeSavingsGoal({ id: "a", name: "First", priority: 1 }),
          makeSavingsGoal({ id: "b", name: "Second", priority: 2 }),
          makeSavingsGoal({ id: "c", name: "Third", priority: 3 }),
          makeSavingsGoal({ id: "d", name: "Fourth", priority: 4 }),
        ]}
        limit={3}
        onDelete={vi.fn()}
        onEdit={vi.fn().mockResolvedValue(undefined)}
        onReorder={onReorder}
      />,
    );
    return onReorder;
  }

  it("shows the goals up to the limit", () => {
    renderFourGoals();
    expect(screen.getByText("Third")).toBeDefined();
  });

  it("leaves out goals past the limit", () => {
    renderFourGoals();
    expect(screen.queryByText("Fourth")).toBeNull();
  });

  it("lets the last goal shown swap with the first hidden one", async () => {
    const onReorder = renderFourGoals();
    const triggers = screen.getAllByRole("button", {
      name: SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel,
    });
    const lastTrigger = triggers[2];
    if (lastTrigger === undefined) throw new Error("Expected three menus");
    fireEvent.click(lastTrigger);
    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: `${SAVINGS_GOAL_LIST_COPY.moveDownButton} Third`,
      }),
    );
    await waitFor(() => {
      expect(onReorder).toHaveBeenCalledWith("c", "d");
    });
  });
});
