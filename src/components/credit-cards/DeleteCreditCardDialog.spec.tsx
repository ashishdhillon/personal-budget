import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DeleteCreditCardDialog,
  type DeleteCreditCardDialogProps,
} from "@/components/credit-cards/DeleteCreditCardDialog";
import { DELETE_CREDIT_CARD_DIALOG_COPY as COPY } from "@/components/credit-cards/DeleteCreditCardDialog.copy";

afterEach(cleanup);

function renderDialog(props: Partial<DeleteCreditCardDialogProps> = {}) {
  render(
    <DeleteCreditCardDialog
      cardName="Rewards Card"
      chargedExpenseNames={[]}
      deleteError={undefined}
      isDeleting={false}
      onConfirm={vi.fn()}
      onOpenChange={vi.fn()}
      open
      {...props}
    />,
  );
}

describe("DeleteCreditCardDialog", () => {
  it("names the card", () => {
    renderDialog();
    expect(screen.getByText(COPY.message("Rewards Card"))).toBeDefined();
  });

  it("lists the expenses charged to the card", () => {
    renderDialog({ chargedExpenseNames: ["Streaming", "Gym"] });
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["Streaming", "Gym"]);
  });

  it("warns in general when the expenses aren't known", () => {
    renderDialog({ chargedExpenseNames: undefined });
    expect(screen.getByText(COPY.expensesUnavailable)).toBeDefined();
  });

  it("calls onConfirm from the delete button", () => {
    const onConfirm = vi.fn();
    renderDialog({ onConfirm });
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("shows the delete error", () => {
    renderDialog({ deleteError: COPY.deleteError });
    expect(screen.getByRole("alert").textContent).toBe(COPY.deleteError);
  });
});
