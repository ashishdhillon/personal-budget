import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CLOSE_GOAL_DIALOG_COPY,
  CLOSED_GOAL_NOTICE_COPY,
  GOAL_PURCHASE_FORM_COPY,
  GOAL_PURCHASE_VIEW_COPY,
} from "@/components/goal-purchase/copy";
import type { GoalPurchaseViewProps } from "@/components/goal-purchase/GoalPurchaseView";
import { GoalPurchaseView } from "@/components/goal-purchase/GoalPurchaseView";
import { GOAL_KIND_FIELD_COPY } from "@/components/savings-goals";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Vacation",
    targetAmount: 3000,
    fundedAmount: 900,
    priority: 1,
    kind: "multi",
    purchases: [{ id: "p1", amount: 400, date: "2026-03-09" }],
    ...overrides,
  };
}

function renderView(overrides: Partial<GoalPurchaseViewProps> = {}) {
  const props: GoalPurchaseViewProps = {
    goal: makeGoal(),
    ledgerCashBalance: 5000,
    ledgerName: "Travel",
    monthlyAllocation: 500,
    purchaseEntries: {},
    referenceDate: new Date(2026, 3, 1),
    siblingGoals: [],
    onClose: vi.fn(),
    onKindChange: vi.fn(),
    onReopen: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
  render(<GoalPurchaseView {...props} />);
  return props;
}

const closeButton = { name: CLOSE_GOAL_DIALOG_COPY.triggerButton };

describe("GoalPurchaseView — a single-purchase goal", () => {
  const single = makeGoal({ kind: "single", purchases: [] });

  it("records the purchase and closes the goal", () => {
    renderView({ goal: single });
    expect(
      screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitClosingButton,
      }),
    ).toBeDefined();
  });

  it("offers no separate close", () => {
    renderView({ goal: single });
    expect(screen.queryByRole("button", closeButton)).toBeNull();
  });

  it("can be closed by hand once reopened with a purchase", () => {
    renderView({ goal: makeGoal({ kind: "single" }) });
    expect(screen.getByRole("button", closeButton)).toBeDefined();
  });
});

describe("GoalPurchaseView — a multi-purchase goal", () => {
  it("records a purchase without closing", () => {
    renderView();
    expect(
      screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitButton,
      }),
    ).toBeDefined();
  });

  it("offers to close the goal", () => {
    renderView();
    expect(screen.getByRole("button", closeButton)).toBeDefined();
  });
});

describe("GoalPurchaseView — a closed goal", () => {
  const closed = makeGoal({ closedAt: "2026-03-20", fundedAmount: 400 });

  it("says when it closed", () => {
    renderView({ goal: closed });
    expect(
      screen.getByText(CLOSED_GOAL_NOTICE_COPY.closedOn("Mar 20, 2026")),
    ).toBeDefined();
  });

  it("takes no purchases", () => {
    renderView({ goal: closed });
    expect(
      screen.queryByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel),
    ).toBeNull();
  });

  it("offers no close", () => {
    renderView({ goal: closed });
    expect(screen.queryByRole("button", closeButton)).toBeNull();
  });

  it("reopens on request", async () => {
    const { onReopen } = renderView({ goal: closed });
    fireEvent.click(
      screen.getByRole("button", {
        name: CLOSED_GOAL_NOTICE_COPY.reopenButton,
      }),
    );
    await waitFor(() => {
      expect(onReopen).toHaveBeenCalledOnce();
    });
  });
});

describe("GoalPurchaseView — switching kind", () => {
  it("saves the chosen kind", async () => {
    const { onKindChange } = renderView({
      goal: makeGoal({ kind: "single", purchases: [] }),
    });
    fireEvent.change(screen.getByLabelText(GOAL_KIND_FIELD_COPY.label), {
      target: { value: "multi" },
    });
    await waitFor(() => {
      expect(onKindChange).toHaveBeenCalledWith("multi");
    });
  });

  it("keeps a multi-purchase goal with purchases from going single", () => {
    renderView();
    const option = screen.getByRole("option", {
      name: GOAL_KIND_FIELD_COPY.singleOption,
    });
    expect(option.hasAttribute("disabled")).toBe(true);
  });

  it("shows an error when the kind is not saved", async () => {
    renderView({
      goal: makeGoal({ kind: "single", purchases: [] }),
      onKindChange: vi.fn().mockRejectedValue(new Error("offline")),
    });
    fireEvent.change(screen.getByLabelText(GOAL_KIND_FIELD_COPY.label), {
      target: { value: "multi" },
    });
    expect((await screen.findByRole("alert")).textContent).toBe(
      GOAL_PURCHASE_VIEW_COPY.kindError,
    );
  });
});
