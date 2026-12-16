import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EDIT_SAVINGS_GOAL_DIALOG_COPY as COPY } from "@/components/savings-goals/copy";
import { EditSavingsGoalDialog } from "@/components/savings-goals/EditSavingsGoalDialog";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

// Funded $900, of which $400 is spent.
const GOAL: FundedSavingsGoal = {
  id: "vacation",
  ledgerId: "ledger-1",
  name: "Vacation",
  targetAmount: 3000,
  fundedAmount: 900,
  priority: 1,
  kind: "multi",
  closedPeriods: [],
  purchases: [
    { id: "p1", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
  ],
};

function typeTarget(value: string) {
  render(
    <EditSavingsGoalDialog
      goal={GOAL}
      showTriggerLabel
      onSave={vi.fn().mockResolvedValue(undefined)}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: COPY.editGoalButton }));
  fireEvent.change(screen.getByLabelText(COPY.targetAmountLabel), {
    target: { value },
  });
}

describe("EditSavingsGoalDialog — target note", () => {
  it("warns that funding above a lowered target is redistributed", () => {
    typeTarget("800");
    expect(
      screen.getByText(COPY.targetOutcome["excess-funding"]),
    ).toBeDefined();
  });

  it("says nothing when the target equals the funding", () => {
    typeTarget("900");
    expect(screen.queryByText(COPY.targetOutcome["excess-funding"])).toBeNull();
  });

  it("says the goal will be ready to close", () => {
    typeTarget("400");
    expect(
      screen.getByText(COPY.targetOutcome["ready-to-close"]),
    ).toBeDefined();
  });

  it("says nothing while the target stays above the funding", () => {
    typeTarget("2000");
    expect(
      Object.values(COPY.targetOutcome).filter(
        (note) => screen.queryByText(note) !== null,
      ),
    ).toEqual([]);
  });
});
