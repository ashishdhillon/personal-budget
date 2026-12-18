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
  owedAmount: 0,
  priority: 1,
  kind: "multi",
  closedPeriods: [],
  purchases: [
    { id: "p1", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
  ],
};

const SPENT_NOTES = [
  COPY.targetOutcome["spent-meets-target"]("$400.00"),
  COPY.targetOutcome["spent-past-target"]("$400.00"),
];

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

  it("says the spending meets a target equal to it", () => {
    typeTarget("400");
    expect(
      screen.getByText(COPY.targetOutcome["spent-meets-target"]("$400.00")),
    ).toBeDefined();
  });

  it("says the spending is more than a target below it", () => {
    typeTarget("250");
    expect(
      screen.getByText(COPY.targetOutcome["spent-past-target"]("$400.00")),
    ).toBeDefined();
  });

  it("says nothing while the target stays above the funding", () => {
    typeTarget("2000");
    expect(
      [COPY.targetOutcome["excess-funding"], ...SPENT_NOTES].filter(
        (note) => screen.queryByText(note) !== null,
      ),
    ).toEqual([]);
  });
});
