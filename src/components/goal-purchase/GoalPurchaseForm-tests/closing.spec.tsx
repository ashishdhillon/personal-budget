import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY as COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

afterEach(cleanup);

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(
    <GoalPurchaseForm
      ledgerCashBalance={10000}
      ledgerName="Travel"
      defaultAmount={640}
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

describe("GoalPurchaseForm — closing the goal", () => {
  it("offers to record and close a single-purchase goal", () => {
    render(
      <GoalPurchaseForm
        closesGoal
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        onSubmit={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: COPY.submitClosingButton }),
    ).toBeDefined();
  });

  it("explains that recording closes a single-purchase goal", () => {
    render(
      <GoalPurchaseForm
        closesGoal
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByText(COPY.closesGoalHint)).toBeDefined();
  });

  it("only records a purchase for a multi-purchase goal", () => {
    renderForm();
    expect(
      screen.getByRole("button", { name: COPY.submitButton }),
    ).toBeDefined();
  });

  it("does not say a multi-purchase goal will close", () => {
    renderForm();
    expect(screen.queryByText(COPY.closesGoalHint)).toBeNull();
  });
});

describe("GoalPurchaseForm — default amount", () => {
  it("pre-fills what is left to spend", () => {
    renderForm();
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("640");
  });

  it("leaves the amount empty when nothing is left to spend", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={0}
        onSubmit={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("");
  });

  it("leaves the amount empty when asked to start blank", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        startBlank
        onSubmit={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("");
  });
});
