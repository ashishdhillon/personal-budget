import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditTransactionDialog } from "@/components/ledger-transactions/EditTransactionDialog";
import { EDIT_TRANSACTION_DIALOG_COPY as COPY } from "@/components/ledger-transactions/EditTransactionDialog.copy";

afterEach(cleanup);

function renderDialog(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(
    <EditTransactionDialog
      open
      onOpenChange={vi.fn()}
      onSubmit={onSubmit}
      isSubmitting={false}
      initialDate={new Date("2026-03-09T00:00:00")}
      initialAmount={400}
      initialDescription="Airfare"
      initialNotes="Booking ref QX4T7B"
    />,
  );
}

function notesField(): HTMLTextAreaElement {
  return screen.getByLabelText<HTMLTextAreaElement>(COPY.notesLabel);
}

describe("EditTransactionDialog — notes", () => {
  it("starts with the expense's notes", () => {
    renderDialog();
    expect(notesField().value).toBe("Booking ref QX4T7B");
  });

  it("submits cleared notes as blank, so they are removed", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderDialog(onSubmit);
    fireEvent.change(notesField(), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: COPY.submitButton }));
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ notes: "" }),
      );
    });
  });

  it("saves edited notes", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderDialog(onSubmit);
    fireEvent.change(notesField(), {
      target: { value: "Booking ref QX4T7C" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.submitButton }));
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ notes: "Booking ref QX4T7C" }),
      );
    });
  });
});
