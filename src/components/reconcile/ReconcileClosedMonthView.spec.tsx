import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileClosedMonthView } from "@/components/reconcile/ReconcileClosedMonthView";
import { RECONCILE_CLOSED_MONTH_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileClosedMonthView.copy";
import { RECONCILE_MISSING_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileMissingInputsView.copy";
import { makeClosedMonth } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

const closedWithoutResult = makeClosedMonth({
  accounts: [{ id: "account-a", name: "Old Checking" }],
  outcome: {
    completeness: { isComplete: false, missingAccountIds: ["account-a"] },
    estimatedExpenseIds: [],
    holdingsNeeded: false,
    missingCardIds: [],
    missingHoldingIds: [],
    result: undefined,
  },
});

describe("ReconcileClosedMonthView", () => {
  it("says a month whose figures can't be shown has ended", () => {
    render(<ReconcileClosedMonthView isUnshowable month="2026-10" />);
    expect(screen.getByText(COPY.unshowable("October 2026"))).toBeDefined();
  });

  it("says it closed without a result rather than asking for inputs", () => {
    render(
      <ReconcileClosedMonthView closed={closedWithoutResult} month="2026-11" />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.closed.heading),
    ).toBeDefined();
  });

  it("doesn't ask for the missing values", () => {
    render(
      <ReconcileClosedMonthView closed={closedWithoutResult} month="2026-11" />,
    );
    expect(
      screen.queryByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.body),
    ).toBeNull();
  });

  it("says nothing was entered for an ended month without a snapshot", () => {
    render(<ReconcileClosedMonthView month="2026-10" />);
    expect(screen.getByText(COPY.nothingEntered("October 2026"))).toBeDefined();
  });

  it("names what was missing when it closed without a result", () => {
    render(
      <ReconcileClosedMonthView closed={closedWithoutResult} month="2026-11" />,
    );
    // The inputs list it too, with "Not entered".
    expect(
      screen
        .getAllByRole("list", {
          name: RECONCILE_MISSING_INPUTS_VIEW_COPY.accountsLabel,
        })
        .map((list) => list.textContent),
    ).toContain("Old Checking");
  });
});
