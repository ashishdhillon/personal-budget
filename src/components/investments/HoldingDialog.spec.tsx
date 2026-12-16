import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  HoldingDialog,
  type HoldingDialogProps,
} from "@/components/investments/HoldingDialog";
import { HOLDING_DIALOG_COPY } from "@/components/investments/HoldingDialog.copy";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function renderDialog(overrides: Partial<HoldingDialogProps> = {}) {
  const onClose = vi.fn();
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <HoldingDialog onClose={onClose} onSubmit={onSubmit} {...overrides} />,
  );
  return { onClose, onSubmit };
}

function fill(name: string, targetPercent: string) {
  fireEvent.change(screen.getByLabelText(HOLDING_DIALOG_COPY.nameLabel), {
    target: { value: name },
  });
  fireEvent.change(
    screen.getByLabelText(HOLDING_DIALOG_COPY.targetPercentLabel),
    { target: { value: targetPercent } },
  );
}

function save() {
  fireEvent.click(screen.getByText(HOLDING_DIALOG_COPY.saveButton));
}

describe("HoldingDialog — title", () => {
  it("titles a new holding", () => {
    renderDialog();
    expect(screen.getByText(HOLDING_DIALOG_COPY.addTitle)).toBeDefined();
  });

  it("titles an existing holding", () => {
    renderDialog({ holding: makeInvestmentAccount() });
    expect(screen.getByText(HOLDING_DIALOG_COPY.editTitle)).toBeDefined();
  });
});

describe("HoldingDialog — retrying", () => {
  it("closes when saving again works", async () => {
    const { onClose } = renderDialog({
      onSubmit: vi
        .fn()
        .mockRejectedValueOnce(new Error("denied"))
        .mockResolvedValue(undefined),
    });
    fill("Bonds", "40");
    save();
    await screen.findByText(HOLDING_DIALOG_COPY.submitError);
    save();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });
});

describe("HoldingDialog — Escape", () => {
  it("closes the dialog", () => {
    const { onClose } = renderDialog();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("is ignored while saving", () => {
    const { onClose } = renderDialog({
      onSubmit: () => new Promise(() => undefined),
    });
    fill("Bonds", "40");
    save();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("HoldingDialog — editing", () => {
  it("starts from the holding's name", () => {
    renderDialog({ holding: makeInvestmentAccount({ name: "Bonds" }) });
    expect(screen.getByDisplayValue("Bonds")).toBeDefined();
  });

  it("starts from the holding's target", () => {
    renderDialog({ holding: makeInvestmentAccount({ targetPercent: 35 }) });
    expect(screen.getByDisplayValue("35")).toBeDefined();
  });
});

describe("HoldingDialog — validation", () => {
  it("requires a name", () => {
    renderDialog();
    fill("  ", "40");
    save();
    expect(
      screen.getByText(HOLDING_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
  });

  it("requires a target", () => {
    renderDialog();
    fill("Bonds", "");
    save();
    expect(
      screen.getByText(HOLDING_DIALOG_COPY.targetPercentRequiredError),
    ).toBeDefined();
  });

  it.each(["-1", "100.5"])("rejects a target of %s", (targetPercent) => {
    renderDialog();
    fill("Bonds", targetPercent);
    save();
    expect(
      screen.getByText(HOLDING_DIALOG_COPY.targetPercentInvalidError),
    ).toBeDefined();
  });

  it("does not save invalid values", () => {
    const { onSubmit } = renderDialog();
    fill("", "40");
    save();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("HoldingDialog — saving", () => {
  it.each([
    { entered: "40", targetPercent: 40 },
    { entered: "0", targetPercent: 0 },
    { entered: "33.5", targetPercent: 33.5 },
  ])("saves a target of $entered", ({ entered, targetPercent }) => {
    const { onSubmit } = renderDialog();
    fill(" Bonds ", entered);
    save();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Bonds", targetPercent });
  });

  it("closes once saved", async () => {
    const { onClose } = renderDialog();
    fill("Bonds", "40");
    save();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it("cannot be cancelled while saving", () => {
    renderDialog({ onSubmit: () => new Promise(() => undefined) });
    fill("Bonds", "40");
    save();
    expect(
      screen.getByText(HOLDING_DIALOG_COPY.cancelButton).closest("button")
        ?.disabled,
    ).toBe(true);
  });

  it("shows an error when saving fails", async () => {
    renderDialog({ onSubmit: vi.fn().mockRejectedValue(new Error("denied")) });
    fill("Bonds", "40");
    save();
    expect(
      await screen.findByText(HOLDING_DIALOG_COPY.submitError),
    ).toBeDefined();
  });
});
