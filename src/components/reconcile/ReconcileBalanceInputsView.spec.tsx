import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

import { ReconcileBalanceInputsView } from "./ReconcileBalanceInputsView";
import { RECONCILE_BALANCE_INPUTS_COPY } from "./ReconcileBalanceInputsView.copy";
import { RECONCILE_FIXED_EXPENSE_VIEW_COPY } from "./ReconcileFixedExpenseView.copy";

afterEach(cleanup);

function makeAccount(
  overrides: Partial<ReconciliationAccount> = {},
): ReconciliationAccount {
  return {
    id: "account-1",
    name: "Chase Checking",
    tier: ReconciliationAccountTier.ShortTerm,
    ...overrides,
  };
}

function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "expense-1",
    name: "Electric bill",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 120,
    ...overrides,
  };
}

const baseProps = {
  accounts: [],
  expenses: [],
  accountBalances: {},
  expenseAmounts: {},
  onAccountBalanceChange: vi.fn(),
  onEditExpense: vi.fn(),
  onExpenseAmountChange: vi.fn(),
};

describe("ReconcileBalanceInputsView — each account renders with name and balance input", () => {
  it("renders the account name", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ name: "Chase Checking" })]}
      />,
    );
    expect(screen.getByText("Chase Checking")).toBeDefined();
  });

  it("renders a balance input for each account", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accounts={[makeAccount({ id: "acc-1", name: "Chase Checking" })]}
      />,
    );
    expect(
      screen.getByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Chase Checking"),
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
    expect(screen.getByDisplayValue("4200")).toBeDefined();
  });
});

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
    expect(screen.getByDisplayValue("350")).toBeDefined();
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
        .getAllByRole("spinbutton")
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

  it("shows the amount the month counts", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[rent]}
        expenseAmounts={{ rent: 1800 }}
      />,
    );
    expect(screen.getByText("$1,800.00")).toBeDefined();
  });

  it("doesn't list a fixed expense charged to a card", () => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        expenses={[
          {
            ...rent,
            cardId: "visa",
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
        .getAllByRole("spinbutton")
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
      RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Chase Checking"),
    ],
    [
      "expense amount",
      RECONCILE_BALANCE_INPUTS_COPY.expenseAmountAriaLabel("Electric bill"),
    ],
  ])("changes the %s by a cent", (_name, label) => {
    render(
      <ReconcileBalanceInputsView
        {...baseProps}
        accountBalances={{ "account-1": 120 }}
        accounts={[makeAccount()]}
        expenseAmounts={{ "expense-1": 120 }}
        expenses={[makeExpense()]}
      />,
    );
    expect(screen.getByLabelText<HTMLInputElement>(label).step).toBe("0.01");
  });
});
