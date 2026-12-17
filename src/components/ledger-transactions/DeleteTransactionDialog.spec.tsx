import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "@/components/ledger-transactions/copy";
import { DeleteTransactionDialog } from "@/components/ledger-transactions/DeleteTransactionDialog";

afterEach(cleanup);

describe("DeleteTransactionDialog", () => {
  it("says the transaction will be deleted", () => {
    render(
      <DeleteTransactionDialog
        open
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByText(COPY.deleteConfirmDescription)).toBeDefined();
  });

  it("names the goal of an expense that was a goal purchase", () => {
    render(
      <DeleteTransactionDialog
        goalName="Vacation"
        open
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByText(COPY.deleteGoalPurchaseDescription("Vacation")),
    ).toBeDefined();
  });

  it("says when the expense's goal was deleted", () => {
    render(
      <DeleteTransactionDialog
        isGoalDeleted
        open
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByText(COPY.deleteDeletedGoalPurchaseDescription),
    ).toBeDefined();
  });

  it("confirms the delete", () => {
    const onConfirm = vi.fn();
    render(
      <DeleteTransactionDialog
        open
        onConfirm={onConfirm}
        onOpenChange={vi.fn()}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteConfirmButton }),
    );
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith();
  });
});
