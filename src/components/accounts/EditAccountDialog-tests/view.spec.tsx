import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/copy";
import { EDIT_ACCOUNT_DIALOG_COPY } from "@/components/accounts/EditAccountDialog.copy";
import { EditAccountDialogView } from "@/components/accounts/EditAccountDialogView";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

afterEach(cleanup);

const baseProps = {
  open: true,
  onOpenChange: vi.fn(),
  tier: ReconciliationAccountTier.ShortTerm,
  name: "Pursue Checking",
  onNameChange: vi.fn(),
  targetFloat: "2000",
  onTargetFloatChange: vi.fn(),
  onTierChange: vi.fn(),
  savedTier: ReconciliationAccountTier.ShortTerm,
  nameError: undefined,
  targetFloatError: undefined,
  submitError: undefined,
  onSubmit: vi.fn(),
  isSubmitting: false,
};

describe("EditAccountDialogView — rendering", () => {
  it("renders the dialog title", () => {
    render(<EditAccountDialogView {...baseProps} />);
    expect(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.title)).toBeDefined();
  });

  it("renders the name field with current value", () => {
    render(<EditAccountDialogView {...baseProps} name="Pursue Checking" />);
    expect(screen.getByDisplayValue("Pursue Checking")).toBeDefined();
  });

  it("renders the target float field for cash accounts", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        tier={ReconciliationAccountTier.ShortTerm}
      />,
    );
    expect(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label)).toBeDefined();
  });

  it("hides the target float field for investment accounts", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        tier={ReconciliationAccountTier.Investment}
      />,
    );
    expect(screen.queryByLabelText(TARGET_FLOAT_FIELD_COPY.label)).toBeNull();
  });

  it("renders the submit button", () => {
    render(<EditAccountDialogView {...baseProps} />);
    expect(
      screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton),
    ).toBeDefined();
  });
});

describe("EditAccountDialogView — name field", () => {
  it("calls onNameChange when name field changes", () => {
    const onNameChange = vi.fn();
    render(
      <EditAccountDialogView {...baseProps} onNameChange={onNameChange} />,
    );
    fireEvent.change(
      screen.getByLabelText(EDIT_ACCOUNT_DIALOG_COPY.nameLabel),
      {
        target: { value: "Bank Account" },
      },
    );
    expect(onNameChange).toHaveBeenCalledWith("Bank Account");
  });

  it("shows nameError when provided", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        nameError={EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError}
      />,
    );
    expect(
      screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
  });
});

function getTypeSelect() {
  return screen.getByLabelText<HTMLSelectElement>(
    CREATE_ACCOUNT_DIALOG_COPY.typeLabel,
  );
}

function changeType(tier: ReconciliationAccountTier) {
  fireEvent.change(getTypeSelect(), { target: { value: tier } });
}

describe("EditAccountDialogView — type field", () => {
  it("offers only the cash types for a cash account", () => {
    render(<EditAccountDialogView {...baseProps} />);
    expect(Array.from(getTypeSelect().options, (o) => o.value)).toEqual([
      ReconciliationAccountTier.LongTerm,
      ReconciliationAccountTier.Reserve,
      ReconciliationAccountTier.ShortTerm,
    ]);
  });

  it("also offers Investment for an Investment account, even with another type chosen", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        savedTier={ReconciliationAccountTier.Investment}
      />,
    );
    expect(Array.from(getTypeSelect().options, (o) => o.value)).toContain(
      ReconciliationAccountTier.Investment,
    );
  });

  it("shows an Investment account's type", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        savedTier={ReconciliationAccountTier.Investment}
        tier={ReconciliationAccountTier.Investment}
      />,
    );
    expect(getTypeSelect().value).toBe(ReconciliationAccountTier.Investment);
  });

  it("calls onTierChange with the chosen type", () => {
    const onTierChange = vi.fn();
    render(
      <EditAccountDialogView {...baseProps} onTierChange={onTierChange} />,
    );
    changeType(ReconciliationAccountTier.Reserve);
    expect(onTierChange).toHaveBeenCalledExactlyOnceWith(
      ReconciliationAccountTier.Reserve,
    );
  });
});

describe("EditAccountDialogView — target float field", () => {
  it("calls onTargetFloatChange when field changes", () => {
    const onTargetFloatChange = vi.fn();
    render(
      <EditAccountDialogView
        {...baseProps}
        onTargetFloatChange={onTargetFloatChange}
      />,
    );
    fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
      target: { value: "3000" },
    });
    expect(onTargetFloatChange).toHaveBeenCalledWith("3000");
  });

  it("shows targetFloatError when provided", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        targetFloatError={TARGET_FLOAT_FIELD_COPY.invalidError}
      />,
    );
    expect(
      screen.getByText(TARGET_FLOAT_FIELD_COPY.invalidError),
    ).toBeDefined();
  });
});

describe("EditAccountDialogView — submit", () => {
  it("calls onSubmit when submit button is clicked", () => {
    const onSubmit = vi.fn();
    render(<EditAccountDialogView {...baseProps} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(onSubmit).toHaveBeenCalled();
  });

  it("shows submitError when provided", () => {
    render(
      <EditAccountDialogView
        {...baseProps}
        submitError={EDIT_ACCOUNT_DIALOG_COPY.submitError}
      />,
    );
    expect(
      screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitError),
    ).toBeDefined();
  });

  it("disables submit while isSubmitting", () => {
    render(<EditAccountDialogView {...baseProps} isSubmitting={true} />);
    const savingBtn = screen
      .getByText(EDIT_ACCOUNT_DIALOG_COPY.savingButton)
      .closest("button");
    expect(savingBtn?.disabled).toBe(true);
  });
});
