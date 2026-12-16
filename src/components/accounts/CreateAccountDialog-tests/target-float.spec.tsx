import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/copy";
import { CreateAccountDialog } from "@/components/accounts/CreateAccountDialog";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const { LongTerm, ShortTerm } = ReconciliationAccountTier;

afterEach(cleanup);

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function renderDialog(tier: ReconciliationAccountTier) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <CreateAccountDialog open onOpenChange={vi.fn()} onSubmit={onSubmit} />,
  );
  fill(CREATE_ACCOUNT_DIALOG_COPY.nameLabel, "Everyday");
  fill(CREATE_ACCOUNT_DIALOG_COPY.typeLabel, tier);
  return onSubmit;
}

describe("CreateAccountDialog — target float", () => {
  it("accepts 0", async () => {
    const onSubmit = renderDialog(ShortTerm);
    fill(TARGET_FLOAT_FIELD_COPY.label, "0");
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        name: "Everyday",
        targetFloat: 0,
        type: ShortTerm,
      });
    });
  });

  it("creates a long-term account without one", async () => {
    const onSubmit = renderDialog(LongTerm);
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
        name: "Everyday",
        targetFloat: undefined,
        type: LongTerm,
      });
    });
  });

  it("creates a long-term account with one set under advanced options", async () => {
    const onSubmit = renderDialog(LongTerm);
    clickButton(TARGET_FLOAT_FIELD_COPY.advancedToggle);
    fill(TARGET_FLOAT_FIELD_COPY.label, "750");
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ targetFloat: 750 }),
      );
    });
  });

  it("shows the error for an invalid value that was collapsed", () => {
    const onSubmit = renderDialog(LongTerm);
    clickButton(TARGET_FLOAT_FIELD_COPY.advancedToggle);
    fill(TARGET_FLOAT_FIELD_COPY.label, "abc");
    clickButton(TARGET_FLOAT_FIELD_COPY.advancedToggle);
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    expect(
      screen.getByText(TARGET_FLOAT_FIELD_COPY.invalidError),
    ).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("collapses again once an invalid value is corrected", () => {
    renderDialog(LongTerm);
    clickButton(TARGET_FLOAT_FIELD_COPY.advancedToggle);
    fill(TARGET_FLOAT_FIELD_COPY.label, "abc");
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    fill(TARGET_FLOAT_FIELD_COPY.label, "500");
    clickButton(TARGET_FLOAT_FIELD_COPY.advancedToggle);
    expect(screen.queryByLabelText(TARGET_FLOAT_FIELD_COPY.label)).toBeNull();
  });

  it("clears the required error when the type changes to long-term", () => {
    renderDialog(ShortTerm);
    clickButton(CREATE_ACCOUNT_DIALOG_COPY.submitButton);
    fill(CREATE_ACCOUNT_DIALOG_COPY.typeLabel, LongTerm);
    expect(
      screen.queryByText(TARGET_FLOAT_FIELD_COPY.requiredError),
    ).toBeNull();
  });
});
