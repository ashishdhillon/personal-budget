import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import {
  baseProps,
  makeExpense,
} from "@/components/reconcile/ReconcileBalanceInputsView-tests/fixtures";
import { RECONCILE_PAST_MONTH_HINT_VIEW_COPY } from "@/components/reconcile/ReconcilePastMonthHintView.copy";

afterEach(cleanup);

function describedBy(name: string) {
  return screen
    .getByLabelText(RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel(name))
    .getAttribute("aria-describedby")
    ?.split(" ")
    .map((id) => document.getElementById(id)?.textContent);
}

describe("ReconcileBalanceInputsView — past month", () => {
  it("hints last month's amount for a bill", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "electric", name: "Electric bill" })]}
        pastExpenseAmounts={{ electric: 96.4 }}
      />,
    );
    expect(describedBy("Electric bill")).toContain(
      RECONCILE_PAST_MONTH_HINT_VIEW_COPY.pastMonth("$96.40"),
    );
  });

  it("shows no hint without last month's amount", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "electric", name: "Electric bill" })]}
        pastExpenseAmounts={{ water: 40 }}
      />,
    );
    expect(screen.queryByText(/Past month/)).toBeNull();
  });
});
