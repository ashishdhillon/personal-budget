import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import {
  baseProps,
  makeAccount,
  makeExpense,
} from "@/components/reconcile/ReconcileBalanceInputsView-tests/fixtures";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY } from "@/components/reconcile/ReconcileFixedExpenseView.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

describe("ReconcileBalanceInputsView — each expense renders with name and amount input", () => {
  it("renders the expense name", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ name: "Electric bill" })]}
      />,
    );
    expect(screen.getByText("Electric bill")).toBeDefined();
  });

  it("renders an amount input for each expense", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "exp-1", name: "Electric bill" })]}
      />,
    );
    expect(
      screen.getByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
      ),
    ).toBeDefined();
  });

  it("pre-fills the expense amount input from expenseAmounts prop", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "exp-1" })]}
        expenseAmounts={{ "exp-1": 350 }}
      />,
    );
    expect(screen.getByDisplayValue("350.00")).toBeDefined();
  });
});

describe("ReconcileBalanceInputsView — fixed expenses", () => {
  const rent = makeExpense({
    id: "rent",
    isFixed: true,
    name: "Rent",
    typicalAmount: 1900,
  });

  it("asks only for the amounts of varying expenses", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[rent, makeExpense({ name: "Electric bill" })]}
      />,
    );
    expect(
      screen
        .getAllByRole("textbox")
        .map((input) => input.getAttribute("aria-label")),
    ).toEqual([
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    ]);
  });

  it("opens the expense to edit it", () => {
    const onEditExpense = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[rent]}
        onEditExpense={onEditExpense}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: RECONCILE_FIXED_EXPENSE_VIEW_COPY.editAriaLabel("Rent"),
      }),
    );
    expect(onEditExpense).toHaveBeenCalledExactlyOnceWith(rent);
  });

  it("shows a fixed expense at its own amount", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[rent]}
        expenseAmounts={{ rent: 1800 }}
      />,
    );
    expect(screen.getByText("$1,900.00")).toBeDefined();
  });

  it("doesn't list a fixed expense charged to a card", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[
          {
            ...rent,
            cardId: "rewards",
            type: ReconciliationExpenseType.NotSetAside,
          },
        ]}
      />,
    );
    expect(screen.queryByText("Rent")).toBeNull();
  });
});

describe("ReconcileBalanceInputsView — expenses that aren't set aside", () => {
  const notSetAside = makeExpense({
    id: "exp-9",
    name: "Streaming",
    type: ReconciliationExpenseType.NotSetAside,
  });

  it("asks only for the amounts of expenses that are set aside", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ name: "Electric bill" }), notSetAside]}
      />,
    );
    expect(
      screen
        .getAllByRole("textbox")
        .map((input) => input.getAttribute("aria-label")),
    ).toEqual([
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    ]);
  });

  it("omits the expenses section when no expense is set aside", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount()]}
        expenses={[notSetAside]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_BALANCE_INPUTS_COPY.expensesSectionHeading),
    ).toBeNull();
  });

  it("shows the empty state when there is nothing else to enter", () => {
    render(
      <ReconcileBalanceInputsView {...baseProps} expenses={[notSetAside]} />,
    );
    expect(
      screen.getByText(RECONCILE_BALANCE_INPUTS_COPY.emptyState),
    ).toBeDefined();
  });
});

describe("ReconcileBalanceInputsView — changing an expense amount input fires onExpenseAmountChange", () => {
  it("calls onExpenseAmountChange with expenseId and parsed number when input changes", () => {
    const onExpenseAmountChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "exp-7", name: "Electric bill" })]}
        onExpenseAmountChange={onExpenseAmountChange}
      />,
    );
    const input = screen.getByLabelText(
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    );
    fireEvent.change(input, { target: { value: "125" } });
    expect(onExpenseAmountChange).toHaveBeenCalledWith("exp-7", 125);
  });

  it("calls onExpenseAmountChange with undefined when input is cleared", () => {
    const onExpenseAmountChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "exp-7", name: "Electric bill" })]}
        expenseAmounts={{ "exp-7": 120 }}
        onExpenseAmountChange={onExpenseAmountChange}
      />,
    );
    const input = screen.getByLabelText(
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    );
    fireEvent.change(input, { target: { value: "" } });
    expect(onExpenseAmountChange).toHaveBeenCalledWith("exp-7", undefined);
  });

  it("refuses a negative expense amount", () => {
    const onExpenseAmountChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[makeExpense({ id: "exp-7", name: "Electric bill" })]}
        onExpenseAmountChange={onExpenseAmountChange}
      />,
    );
    const input = screen.getByLabelText(
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    );
    fireEvent.change(input, { target: { value: "-5" } });
    expect(onExpenseAmountChange).not.toHaveBeenCalled();
  });
});
