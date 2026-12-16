import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EXPENSE_CARD_FIELD_COPY } from "@/components/expenses/ExpenseCardField.copy";
import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
import { EditExpenseDialogView } from "@/components/reconcile/EditExpenseDialogView";

afterEach(cleanup);

const cards = [{ id: "rewards", name: "Rewards Card" }];

const baseProps = {
  cardId: undefined,
  cards,
  expense: undefined,
  onCardIdChange: vi.fn(),
  open: true,
  onOpenChange: vi.fn(),
  name: "Electric bill",
  onNameChange: vi.fn(),
  typicalAmount: "120",
  onTypicalAmountChange: vi.fn(),
  nameError: undefined,
  typicalAmountError: undefined,
  submitError: undefined,
  onSubmit: vi.fn(),
  isFixed: true,
  isSubmitting: false,
  onIsFixedChange: vi.fn(),
};

describe("EditExpenseDialogView — rendering", () => {
  it("renders the dialog title", () => {
    render(<EditExpenseDialogView {...baseProps} />);
    expect(screen.getByText(EDIT_EXPENSE_DIALOG_COPY.title)).toBeDefined();
  });

  it("renders the name field with current value", () => {
    render(<EditExpenseDialogView {...baseProps} name="Electric bill" />);
    expect(screen.getByDisplayValue("Electric bill")).toBeDefined();
  });

  it("renders the amount field with current value", () => {
    render(<EditExpenseDialogView {...baseProps} typicalAmount="120" />);
    expect(screen.getByDisplayValue("120")).toBeDefined();
  });

  it("renders the submit button", () => {
    render(<EditExpenseDialogView {...baseProps} />);
    expect(
      screen.getByText(EDIT_EXPENSE_DIALOG_COPY.submitButton),
    ).toBeDefined();
  });
});

describe("EditExpenseDialogView — name field", () => {
  it("calls onNameChange when name field changes", () => {
    const onNameChange = vi.fn();
    render(
      <EditExpenseDialogView {...baseProps} onNameChange={onNameChange} />,
    );
    fireEvent.change(
      screen.getByLabelText(EDIT_EXPENSE_DIALOG_COPY.nameLabel),
      {
        target: { value: "Gas bill" },
      },
    );
    expect(onNameChange).toHaveBeenCalledWith("Gas bill");
  });

  it("shows nameError when provided", () => {
    render(
      <EditExpenseDialogView
        {...baseProps}
        nameError={EDIT_EXPENSE_DIALOG_COPY.nameRequiredError}
      />,
    );
    expect(
      screen.getByText(EDIT_EXPENSE_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
  });
});

describe("EditExpenseDialogView — card field", () => {
  it("reports the chosen card", () => {
    const onCardIdChange = vi.fn();
    render(
      <EditExpenseDialogView {...baseProps} onCardIdChange={onCardIdChange} />,
    );
    fireEvent.change(screen.getByLabelText(EXPENSE_CARD_FIELD_COPY.label), {
      target: { value: "rewards" },
    });
    expect(onCardIdChange).toHaveBeenCalledExactlyOnceWith("rewards");
  });
});

describe("EditExpenseDialogView — amount field", () => {
  it("calls onTypicalAmountChange when field changes", () => {
    const onTypicalAmountChange = vi.fn();
    render(
      <EditExpenseDialogView
        {...baseProps}
        onTypicalAmountChange={onTypicalAmountChange}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(EDIT_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "250" } },
    );
    expect(onTypicalAmountChange).toHaveBeenCalledWith("250");
  });

  it("shows typicalAmountError when provided", () => {
    render(
      <EditExpenseDialogView
        {...baseProps}
        typicalAmountError={EDIT_EXPENSE_DIALOG_COPY.amountInvalidError}
      />,
    );
    expect(
      screen.getByText(EDIT_EXPENSE_DIALOG_COPY.amountInvalidError),
    ).toBeDefined();
  });
});

describe("EditExpenseDialogView — submit", () => {
  it("calls onSubmit when submit button is clicked", () => {
    const onSubmit = vi.fn();
    render(<EditExpenseDialogView {...baseProps} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByText(EDIT_EXPENSE_DIALOG_COPY.submitButton));
    expect(onSubmit).toHaveBeenCalled();
  });

  it("shows submitError when provided", () => {
    render(
      <EditExpenseDialogView
        {...baseProps}
        submitError={EDIT_EXPENSE_DIALOG_COPY.submitError}
      />,
    );
    expect(
      screen.getByText(EDIT_EXPENSE_DIALOG_COPY.submitError),
    ).toBeDefined();
  });

  it("disables submit while isSubmitting", () => {
    render(<EditExpenseDialogView {...baseProps} isSubmitting={true} />);
    const savingBtn = screen
      .getByText(EDIT_EXPENSE_DIALOG_COPY.savingButton)
      .closest("button");
    expect(savingBtn?.disabled).toBe(true);
  });
});

describe("EditExpenseDialogView — amount label", () => {
  it.each([
    ["exact for a fixed expense", true, EDIT_EXPENSE_DIALOG_COPY.amountLabel],
    [
      "typical for a varying one",
      false,
      EDIT_EXPENSE_DIALOG_COPY.amountLabelVaries,
    ],
  ])("calls the amount %s", (_name, isFixed, label) => {
    render(<EditExpenseDialogView {...baseProps} isFixed={isFixed} />);
    expect(screen.getByLabelText(label)).toBeDefined();
  });
});
