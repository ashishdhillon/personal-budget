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

afterEach(cleanup);

describe("CreateAccountDialog integration", () => {
  describe("Submitting persists the account via the service layer", () => {
    it("calls onSubmit with name, type, and targetFloat for a cash account", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "My Savings" } },
      );
      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.Reserve } },
      );
      fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
        target: { value: "5000" },
      });
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({
          name: "My Savings",
          type: ReconciliationAccountTier.Reserve,
          targetFloat: 5000,
        });
      });
    });

    it("shows name error and does not call onSubmit when name is empty", async () => {
      const onSubmit = vi.fn();
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.ShortTerm } },
      );
      fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
        target: { value: "1000" },
      });
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(CREATE_ACCOUNT_DIALOG_COPY.nameRequiredError),
        ).toBeDefined();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("shows type error and does not call onSubmit when type is not selected", async () => {
      const onSubmit = vi.fn();
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "Checking" } },
      );
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(CREATE_ACCOUNT_DIALOG_COPY.typeRequiredError),
        ).toBeDefined();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("shows target float error when submitting a cash account with no float", async () => {
      const onSubmit = vi.fn();
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "Checking" } },
      );
      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.ShortTerm } },
      );
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(TARGET_FLOAT_FIELD_COPY.requiredError),
        ).toBeDefined();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("shows target float error when submitting with a negative float", async () => {
      const onSubmit = vi.fn();
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "Checking" } },
      );
      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.ShortTerm } },
      );
      fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
        target: { value: "-500" },
      });
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(TARGET_FLOAT_FIELD_COPY.invalidError),
        ).toBeDefined();
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("shows submit error when onSubmit rejects", async () => {
      const onSubmit = vi.fn().mockRejectedValue(new Error("Network error"));
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "Checking" } },
      );
      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.ShortTerm } },
      );
      fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
        target: { value: "2000" },
      });
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(
          screen.getByText(CREATE_ACCOUNT_DIALOG_COPY.submitError),
        ).toBeDefined();
      });
    });

    it("calls onOpenChange with false after successful submission", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      const onOpenChange = vi.fn();
      render(
        <CreateAccountDialog
          open={true}
          onOpenChange={onOpenChange}
          onSubmit={onSubmit}
        />,
      );

      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.nameLabel),
        { target: { value: "Checking" } },
      );
      fireEvent.change(
        screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
        { target: { value: ReconciliationAccountTier.ShortTerm } },
      );
      fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
        target: { value: "2000" },
      });
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });
});
