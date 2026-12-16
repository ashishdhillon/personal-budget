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
});
