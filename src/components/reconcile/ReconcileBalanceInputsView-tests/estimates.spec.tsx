import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import {
  baseProps,
  makeExpense,
} from "@/components/reconcile/ReconcileBalanceInputsView-tests/fixtures";
import { currencyFormatter } from "@/lib/formatters";

afterEach(cleanup);

describe("ReconcileBalanceInputsView — estimated bills", () => {
  it("shows a bill's expected amount as the placeholder", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ name: "Electric bill", typicalAmount: 85 })]}
      />,
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(
        RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
      ).placeholder,
    ).toBe(currencyFormatter.format(85));
  });

  it("marks a bill with no amount entered as estimated", () => {
    render(
      <ReconcileBalanceInputsView {...baseProps} expenses={[makeExpense()]} />,
    );
    expect(
      screen.getByText(RECONCILE_BALANCE_INPUTS_COPY.estimatedMarker),
    ).toBeDefined();
  });

  it("explains the estimate", () => {
    render(
      <ReconcileBalanceInputsView {...baseProps} expenses={[makeExpense()]} />,
    );
    expect(
      screen.getByText(RECONCILE_BALANCE_INPUTS_COPY.estimatedHint),
    ).toBeDefined();
  });

  it("doesn't mark a bill with an amount entered", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenseAmounts={{ "expense-1": 0 }}
        expenses={[makeExpense()]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_BALANCE_INPUTS_COPY.estimatedMarker),
    ).toBeNull();
  });

  it("doesn't mark a fixed bill", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ isFixed: true })]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_BALANCE_INPUTS_COPY.estimatedMarker),
    ).toBeNull();
  });
});
