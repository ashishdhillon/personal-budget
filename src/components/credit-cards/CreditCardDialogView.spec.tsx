import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CREDIT_CARD_DIALOG_COPY as COPY } from "@/components/credit-cards/CreditCardDialog.copy";
import {
  CreditCardDialogView,
  type CreditCardDialogViewProps,
} from "@/components/credit-cards/CreditCardDialogView";

afterEach(cleanup);

function renderView(props: Partial<CreditCardDialogViewProps> = {}) {
  render(
    <CreditCardDialogView
      name="Rewards Card"
      nameError={undefined}
      onNameChange={() => undefined}
      onOpenChange={() => undefined}
      onSubmit={() => undefined}
      open
      submitError={undefined}
      {...props}
    />,
  );
}

describe("CreditCardDialogView", () => {
  it.each([COPY.submittingButton, COPY.cancelButton])(
    "disables the %s button while saving",
    (name) => {
      renderView({ isSubmitting: true });
      expect(
        screen.getByRole<HTMLButtonElement>("button", { name }).disabled,
      ).toBe(true);
    },
  );

  it.each([
    [false, COPY.addTitle],
    [true, COPY.editTitle],
  ])("with isEditing %s, is titled %s", (isEditing, title) => {
    renderView({ isEditing });
    expect(screen.getByRole("heading", { name: title })).toBeDefined();
  });
});
