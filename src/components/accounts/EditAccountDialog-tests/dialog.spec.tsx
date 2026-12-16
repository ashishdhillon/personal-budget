import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/copy";
import { EditAccountDialog } from "@/components/accounts/EditAccountDialog";
import { EDIT_ACCOUNT_DIALOG_COPY } from "@/components/accounts/EditAccountDialog.copy";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

afterEach(cleanup);

function changeType(tier: ReconciliationAccountTier) {
  fireEvent.change(
    screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
    { target: { value: tier } },
  );
}

function makeAccount(
  overrides: Partial<ReconciliationAccount> = {},
): ReconciliationAccount {
  return {
    id: "account-1",
    name: "Pursue Checking",
    tier: ReconciliationAccountTier.ShortTerm,
    targetFloat: 2000,
    ...overrides,
  };
}

function renderContainer(
  overrides: Partial<Parameters<typeof EditAccountDialog>[0]> = {},
) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onOpenChange = vi.fn();
  const props = {
    open: true,
    onOpenChange,
    account: makeAccount(),
    onSubmit: onSave,
    ...overrides,
  };
  const result = render(<EditAccountDialog {...props} />);
  return { ...result, onSave, onOpenChange };
}

describe("EditAccountDialog — validation", () => {
  it("shows name required error and does not call onSubmit when name is empty", () => {
    const { onSave } = renderContainer();
    fireEvent.change(
      screen.getByLabelText(EDIT_ACCOUNT_DIALOG_COPY.nameLabel),
      { target: { value: "" } },
    );
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
  });

  it("shows target float error and does not call onSubmit when amount is invalid for cash accounts", () => {
    const { onSave } = renderContainer({
      account: makeAccount({ tier: ReconciliationAccountTier.ShortTerm }),
    });
    fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
      target: { value: "-5" },
    });
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText(TARGET_FLOAT_FIELD_COPY.invalidError),
    ).toBeDefined();
  });

  it("shows target float required error and does not call onSubmit when field is cleared for cash accounts", () => {
    const { onSave } = renderContainer({
      account: makeAccount({ tier: ReconciliationAccountTier.ShortTerm }),
    });
    fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText(TARGET_FLOAT_FIELD_COPY.requiredError),
    ).toBeDefined();
  });
});

describe("EditAccountDialog — changing an Investment account to a cash type", () => {
  it("requires a target float", () => {
    const { onSave } = renderContainer({
      account: makeAccount({
        targetFloat: undefined,
        tier: ReconciliationAccountTier.Investment,
      }),
    });
    changeType(ReconciliationAccountTier.Reserve);
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(
      screen.getByText(TARGET_FLOAT_FIELD_COPY.requiredError),
    ).toBeDefined();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("EditAccountDialog — submit", () => {
  it("calls onSubmit with correct id and values on valid submit", async () => {
    const { onSave } = renderContainer({
      account: makeAccount({
        id: "account-42",
        name: "Savings",
        tier: ReconciliationAccountTier.ShortTerm,
        targetFloat: 1000,
      }),
    });
    fireEvent.change(
      screen.getByLabelText(EDIT_ACCOUNT_DIALOG_COPY.nameLabel),
      { target: { value: "Updated Savings" } },
    );
    fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
      target: { value: "3000" },
    });
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("account-42", {
        name: "Updated Savings",
        targetFloat: 3000,
        tier: ReconciliationAccountTier.ShortTerm,
      });
    });
  });

  it("submits a new type with the same account id", async () => {
    const { onSave } = renderContainer({
      account: makeAccount({ id: "account-42", targetFloat: 1000 }),
    });
    changeType(ReconciliationAccountTier.Reserve);
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("account-42", {
        name: "Pursue Checking",
        targetFloat: 1000,
        tier: ReconciliationAccountTier.Reserve,
      });
    });
  });

  it("submits an Investment account without a target float", async () => {
    const { onSave } = renderContainer({
      account: makeAccount({
        targetFloat: undefined,
        tier: ReconciliationAccountTier.Investment,
      }),
    });
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("account-1", {
        name: "Pursue Checking",
        targetFloat: undefined,
        tier: ReconciliationAccountTier.Investment,
      });
    });
  });

  it("shows submit error when onSubmit rejects", async () => {
    const { onSave } = renderContainer();
    onSave.mockRejectedValue(new Error("Network error"));
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    await waitFor(() => {
      expect(
        screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitError),
      ).toBeDefined();
    });
  });
});

describe("EditAccountDialog — form reset on close", () => {
  it("clears errors when the dialog is closed", () => {
    const { onOpenChange } = renderContainer();
    fireEvent.change(
      screen.getByLabelText(EDIT_ACCOUNT_DIALOG_COPY.nameLabel),
      { target: { value: "" } },
    );
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.submitButton));
    expect(
      screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError),
    ).toBeDefined();
    fireEvent.click(screen.getByText(EDIT_ACCOUNT_DIALOG_COPY.cancelButton));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
