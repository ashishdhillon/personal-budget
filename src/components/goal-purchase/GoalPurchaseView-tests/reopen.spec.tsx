import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  GOAL_PURCHASE_FORM_COPY,
  REOPEN_GOAL_DIALOG_COPY,
} from "@/components/goal-purchase/copy";
import type { PurchaseFormData } from "@/components/goal-purchase/GoalPurchaseForm";
import {
  GoalPurchaseView,
  type GoalPurchaseViewProps,
} from "@/components/goal-purchase/GoalPurchaseView";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

const CLOSED: FundedSavingsGoal = {
  id: "concert",
  ledgerId: "fun",
  name: "Concert",
  targetAmount: 150,
  fundedAmount: 150,
  owedAmount: 0,
  priority: 1,
  kind: "single",
  closedAt: "2026-02-20",
  closedPeriods: [],
  purchases: [
    { id: "p1", amount: 140, date: "2026-02-20", transactionId: "tx-1" },
  ],
};

const CANCELLED: PurchaseFormData = {
  amount: 145,
  date: "2026-02-21",
  description: "Front row",
  notes: "Gate B",
};

function makeProps(
  overrides: Partial<GoalPurchaseViewProps> = {},
): GoalPurchaseViewProps {
  return {
    goal: CLOSED,
    ledgerCashBalance: 5000,
    ledgerName: "Fun",
    ledgers: [{ id: "fun", name: "Fun" }],
    monthlyAllocation: 100,
    purchaseEntries: {
      "tx-1": { amount: 145, date: "2026-02-21", description: "Front row" },
    },
    referenceDate: new Date(2026, 3, 1),
    siblingGoals: [],
    onClose: vi.fn(),
    onDeletePurchase: vi.fn(),
    onEditGoal: vi.fn(),
    onEditPurchase: vi.fn(),
    onKindChange: vi.fn(),
    onReopen: vi.fn().mockResolvedValue(CANCELLED),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

/** Reopens through the dialog, then shows the goal reopened, as the live data would. */
async function reopen() {
  const props = makeProps();
  const { rerender } = render(<GoalPurchaseView {...props} />);
  fireEvent.click(
    screen.getByRole("button", { name: REOPEN_GOAL_DIALOG_COPY.triggerButton }),
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: REOPEN_GOAL_DIALOG_COPY.confirmButton,
    }),
  );
  rerender(
    <GoalPurchaseView
      {...props}
      goal={{ ...CLOSED, closedAt: undefined, fundedAmount: 0, purchases: [] }}
      purchaseEntries={{}}
    />,
  );
  return screen.findByDisplayValue("Front row");
}

describe("GoalPurchaseView — reopening a single-purchase goal", () => {
  it("names the purchase it will remove", () => {
    render(<GoalPurchaseView {...makeProps()} />);
    fireEvent.click(
      screen.getByRole("button", {
        name: REOPEN_GOAL_DIALOG_COPY.triggerButton,
      }),
    );
    expect(
      screen.getByText(REOPEN_GOAL_DIALOG_COPY.description("$145.00")),
    ).toBeDefined();
  });

  it("fills the purchase form with the cancelled purchase's amount", async () => {
    await reopen();
    expect(
      screen.getByLabelText<HTMLInputElement>(
        GOAL_PURCHASE_FORM_COPY.amountLabel,
      ).value,
    ).toBe("145");
  });

  it("fills the purchase form with the cancelled purchase's date", async () => {
    await reopen();
    expect(
      screen.getByLabelText<HTMLInputElement>(GOAL_PURCHASE_FORM_COPY.dateLabel)
        .value,
    ).toBe("2026-02-21");
  });

  it("fills the purchase form with the cancelled purchase's notes", async () => {
    await reopen();
    expect(
      screen.getByLabelText<HTMLTextAreaElement>(
        GOAL_PURCHASE_FORM_COPY.notesLabel,
      ).value,
    ).toBe("Gate B");
  });
});
