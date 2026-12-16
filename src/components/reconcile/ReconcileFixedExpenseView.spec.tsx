import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ReconcileFixedExpenseView,
  type ReconcileFixedExpenseViewProps,
} from "@/components/reconcile/ReconcileFixedExpenseView";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";

afterEach(cleanup);

function renderExpense(props: Partial<ReconcileFixedExpenseViewProps> = {}) {
  const onEdit = vi.fn();
  render(
    <ul>
      <ReconcileFixedExpenseView
        amount={1900}
        currentAmount={1900}
        name="Rent"
        onEdit={onEdit}
        {...props}
      />
    </ul>,
  );
  return onEdit;
}

describe("ReconcileFixedExpenseView", () => {
  it("shows the amount the month counts", () => {
    renderExpense({ amount: 1800 });
    expect(screen.getByText("$1,800.00")).toBeDefined();
  });

  it("has no input", () => {
    renderExpense();
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });

  it("opens the expense", () => {
    const onEdit = renderExpense();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editAriaLabel("Rent") }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it.each([
    [
      "the expense's amount beside the saved one",
      1800,
      COPY.expenseNow("$1,900.00"),
    ],
    ["the saved amount beside the expense's", 1900, COPY.savedAs("$1,800.00")],
  ])("notes %s when they differ", (_name, amount, note) => {
    renderExpense({ amount, isSaved: true, savedAmount: 1800 });
    expect(screen.getByText(note)).toBeDefined();
  });

  it("notes an expense the saved month doesn't have", () => {
    renderExpense({ isSaved: true });
    expect(screen.getByText(COPY.notSaved)).toBeDefined();
  });

  it.each([
    ["never saved", {}],
    ["saved with the same amount", { isSaved: true, savedAmount: 1900 }],
  ])("shows no note for a month %s", (_name, props) => {
    renderExpense(props);
    expect(screen.getByRole("listitem").textContent).toBe(
      `Rent$1,900.00${COPY.editButton}`,
    );
  });
});
