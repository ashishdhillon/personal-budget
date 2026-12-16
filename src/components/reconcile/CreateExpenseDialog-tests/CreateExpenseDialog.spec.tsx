import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EXPENSE_CARD_FIELD_COPY } from "@/components/expenses/ExpenseCardField.copy";
import { EXPENSE_FIXED_FIELD_COPY } from "@/components/expenses/ExpenseFixedField.copy";
import { CreateExpenseDialog } from "@/components/reconcile/CreateExpenseDialog";
import { CREATE_EXPENSE_DIALOG_COPY } from "@/components/reconcile/CreateExpenseDialog.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

const cards = [{ id: "rewards", name: "Rewards Card" }];

describe("CreateExpenseDialog — container integration", () => {
  it.each([
    ["", undefined, ReconciliationExpenseType.StatementBalance],
    ["rewards", "rewards", ReconciliationExpenseType.NotSetAside],
  ])(
    "submits the entered expense with the card choice %j",
    async (choice, cardId, type) => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);

      render(
        <CreateExpenseDialog
          cards={cards}
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
        { target: { value: "Electric bill" } },
      );
      fireEvent.change(screen.getByLabelText(EXPENSE_CARD_FIELD_COPY.label), {
        target: { value: choice },
      });
      fireEvent.change(
        screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
        { target: { value: "120" } },
      );
      fireEvent.click(
        screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton),
      );

      await vi.waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({
          cardId,
          isFixed: true,
          name: "Electric bill",
          type,
          typicalAmount: 120,
        });
      });
    },
  );

  it("submits a varying expense when the box is cleared", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "120" } },
    );
    fireEvent.click(screen.getByLabelText(EXPENSE_FIXED_FIELD_COPY.label));
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ isFixed: false }),
      );
    });
  });

  it("turns the box back on after the dialog closes", () => {
    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    const box = screen.getByLabelText<HTMLInputElement>(
      EXPENSE_FIXED_FIELD_COPY.label,
    );
    fireEvent.click(box);
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.cancelButton));
    expect(box.checked).toBe(true);
  });

  it("shows name required error and does not call onSubmit when name is empty", () => {
    const onSubmit = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "100" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    expect(
      screen.getByText(CREATE_EXPENSE_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows amount invalid error and does not call onSubmit when amount is invalid", () => {
    const onSubmit = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    expect(
      screen.getByText(CREATE_EXPENSE_DIALOG_COPY.amountInvalidError),
    ).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows amount invalid error and does not call onSubmit when amount is zero", () => {
    const onSubmit = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "0" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    expect(
      screen.getByText(CREATE_EXPENSE_DIALOG_COPY.amountInvalidError),
    ).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows amount invalid error and does not call onSubmit when amount is negative", () => {
    const onSubmit = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "-5" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    expect(
      screen.getByText(CREATE_EXPENSE_DIALOG_COPY.amountInvalidError),
    ).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onOpenChange with false after a successful submit", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "120" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    await vi.waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows submit error and does not call onOpenChange when onSubmit rejects", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("network error"));
    const onOpenChange = vi.fn();

    render(
      <CreateExpenseDialog
        cards={cards}
        open={true}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.nameLabel),
      { target: { value: "Electric bill" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "120" } },
    );
    fireEvent.click(screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitButton));

    await vi.waitFor(() => {
      expect(
        screen.getByText(CREATE_EXPENSE_DIALOG_COPY.submitError),
      ).toBeDefined();
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
