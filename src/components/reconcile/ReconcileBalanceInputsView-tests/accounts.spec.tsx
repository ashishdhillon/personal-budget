import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";
import { ReconcileBalanceInputsView } from "@/components/reconcile/ReconcileBalanceInputsView";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import {
  baseProps,
  makeAccount,
  makeExpense,
} from "@/components/reconcile/ReconcileBalanceInputsView-tests/fixtures";

afterEach(cleanup);

describe("ReconcileBalanceInputsView — each account renders with name and balance input", () => {
  it("shows a $ beside the balance input", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ name: "Pursue Checking" })]}
      />,
    );
    expect(
      screen.getByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel(
          "Pursue Checking",
        ),
      ).parentElement?.textContent,
    ).toContain(CURRENCY_INPUT_COPY.prefix);
  });

  it("renders the account name", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ name: "Pursue Checking" })]}
      />,
    );
    expect(screen.getByText("Pursue Checking")).toBeDefined();
  });

  it("renders a balance input for each account", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ id: "acc-1", name: "Pursue Checking" })]}
      />,
    );
    expect(
      screen.getByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel(
          "Pursue Checking",
        ),
      ),
    ).toBeDefined();
  });

  it("pre-fills the account balance input from accountBalances prop", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ id: "acc-1" })]}
        accountBalances={{ "acc-1": 4200 }}
      />,
    );
    expect(screen.getByDisplayValue("4,200.00")).toBeDefined();
  });
});

describe("ReconcileBalanceInputsView — changing an account balance input fires onAccountBalanceChange", () => {
  it("calls onAccountBalanceChange with accountId and parsed number when input changes", () => {
    const onAccountBalanceChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ id: "acc-42", name: "Savings" })]}
        onAccountBalanceChange={onAccountBalanceChange}
      />,
    );
    const input = screen.getByLabelText(
      RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Savings"),
    );
    fireEvent.change(input, { target: { value: "8500" } });
    expect(onAccountBalanceChange).toHaveBeenCalledWith("acc-42", 8500);
  });

  it("calls onAccountBalanceChange with undefined when input is cleared", () => {
    const onAccountBalanceChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ id: "acc-42", name: "Savings" })]}
        accountBalances={{ "acc-42": 100 }}
        onAccountBalanceChange={onAccountBalanceChange}
      />,
    );
    const input = screen.getByLabelText(
      RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Savings"),
    );
    fireEvent.change(input, { target: { value: "" } });
    expect(onAccountBalanceChange).toHaveBeenCalledWith("acc-42", undefined);
  });
});

describe("ReconcileBalanceInputsView — empty state when no accounts and no expenses", () => {
  it("shows the empty state message when no accounts and no expenses are provided", () => {
    render(<ReconcileBalanceInputsView {...baseProps} />);
    expect(
      screen.getByText(RECONCILE_BALANCE_INPUTS_COPY.emptyState),
    ).toBeDefined();
  });

  it("does not show the empty state message when at least one account is provided", () => {
    render(
      <ReconcileBalanceInputsView {...baseProps} accounts={[makeAccount()]} />,
    );
    expect(
      screen.queryByText(RECONCILE_BALANCE_INPUTS_COPY.emptyState),
    ).toBeNull();
  });

  it("does not show the empty state message when at least one expense is provided", () => {
    render(
      <ReconcileBalanceInputsView {...baseProps} expenses={[makeExpense()]} />,
    );
    expect(
      screen.queryByText(RECONCILE_BALANCE_INPUTS_COPY.emptyState),
    ).toBeNull();
  });
});

describe("ReconcileBalanceInputsView — stepping an amount", () => {
  it.each([
    [
      "account balance",
      RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Pursue Checking"),
    ],
    [
      "expense amount",
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    ],
  ])("changes the %s by a cent", (_name, label) => {
    const onChange = vi.fn();
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accountBalances={{ "account-1": 120 }}
        accounts={[makeAccount()]}
        expenseAmounts={{ "expense-1": 120 }}
        expenses={[makeExpense()]}
        onAccountBalanceChange={onChange}
        onExpenseAmountChange={onChange}
      />,
    );
    fireEvent.keyDown(screen.getByLabelText(label), { key: "ArrowUp" });
    expect(onChange.mock.lastCall?.at(-1)).toBe(120.01);
  });
});
