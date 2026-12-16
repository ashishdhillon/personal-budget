import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DeleteHoldingDialog,
  type DeleteHoldingDialogProps,
} from "@/components/investments/DeleteHoldingDialog";
import { DELETE_HOLDING_DIALOG_COPY } from "@/components/investments/DeleteHoldingDialog.copy";

afterEach(cleanup);

function renderDialog(overrides: Partial<DeleteHoldingDialogProps> = {}) {
  const onClose = vi.fn();
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  render(
    <DeleteHoldingDialog
      holdingName="Bonds"
      onClose={onClose}
      onConfirm={onConfirm}
      {...overrides}
    />,
  );
  return { onClose, onConfirm };
}

function confirmDelete() {
  fireEvent.click(screen.getByText(DELETE_HOLDING_DIALOG_COPY.confirmButton));
}

describe("DeleteHoldingDialog", () => {
  it("names the holding", () => {
    renderDialog();
    expect(
      screen.getByText(DELETE_HOLDING_DIALOG_COPY.message("Bonds")),
    ).toBeDefined();
  });

  it("does not delete when cancelled", () => {
    const { onConfirm } = renderDialog();
    fireEvent.click(screen.getByText(DELETE_HOLDING_DIALOG_COPY.cancelButton));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("closes once deleted", async () => {
    const { onClose } = renderDialog();
    confirmDelete();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it("cannot be confirmed twice", () => {
    renderDialog({ onConfirm: () => new Promise(() => undefined) });
    confirmDelete();
    expect(
      screen
        .getByText(DELETE_HOLDING_DIALOG_COPY.deletingButton)
        .closest("button")?.disabled,
    ).toBe(true);
  });

  it("ignores Escape while deleting", () => {
    const { onClose } = renderDialog({
      onConfirm: () => new Promise(() => undefined),
    });
    confirmDelete();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes when deleting again works", async () => {
    const { onClose } = renderDialog({
      onConfirm: vi
        .fn()
        .mockRejectedValueOnce(new Error("denied"))
        .mockResolvedValue(undefined),
    });
    confirmDelete();
    await screen.findByText(DELETE_HOLDING_DIALOG_COPY.deleteError);
    confirmDelete();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it("shows an error when deleting fails", async () => {
    renderDialog({ onConfirm: vi.fn().mockRejectedValue(new Error("denied")) });
    confirmDelete();
    expect(
      await screen.findByText(DELETE_HOLDING_DIALOG_COPY.deleteError),
    ).toBeDefined();
  });
});
